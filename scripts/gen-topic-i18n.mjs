#!/usr/bin/env node
// Generates the translated "Learn topics" reader content.
//
// Every concept in worker/topics/ap10-ch*.ts is written in English. The reader
// must switch language completely, so this script translates the explanation
// paragraphs, the key points and the worked example of each concept into the
// four interface languages and writes them to worker/topics/i18n/.
//
// Usage:
//   node scripts/gen-topic-i18n.mjs            # all four languages
//   node scripts/gen-topic-i18n.mjs te hi      # only the languages named
//   LIMIT=4 node scripts/gen-topic-i18n.mjs te # first few concepts (smoke test)
//
// The translations come from the public Bing translator endpoint that the
// Bing Translate page itself uses; results are cached in /tmp so a re-run only
// fetches what is missing. Maths notation (a = bq + r, 2^3, HCF) is preserved
// because the whole concept is sent as one block separated by "###" lines.
import fs from 'node:fs';
import path from 'node:path';
import { TOPIC_CONCEPTS } from '../worker/topics/concepts.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'worker', 'topics', 'i18n');
const CACHE_FILE = '/tmp/topic-i18n-cache.json';
const SEP = '\n###\n';
const ALL_LANGUAGES = ['hi', 'kn', 'te', 'ta'];
const requested = process.argv.slice(2).filter((value) => ALL_LANGUAGES.includes(value));
const languages = requested.length ? requested : ALL_LANGUAGES;
const limit = Number(process.env.LIMIT ?? 0);
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const INDIC = /[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/;

let credentials = null;

async function loadCredentials() {
  const response = await fetch('https://www.bing.com/translator', { headers: { 'user-agent': UA } });
  if (!response.ok) throw new Error(`translator page ${response.status}`);
  const html = await response.text();
  const helper = /params_AbusePreventionHelper\s*=\s*\[(\d+),"([^"]+)"/.exec(html);
  const ig = /IG:"([A-F0-9]+)"/.exec(html);
  if (!helper || !ig) throw new Error('translator credentials not found');
  credentials = { key: helper[1], token: helper[2], ig: ig[1], at: Date.now() };
}

async function translateOnce(text, language) {
  if (!credentials || Date.now() - credentials.at > 20 * 60 * 1000) await loadCredentials();
  const body = new URLSearchParams({
    fromLang: 'en',
    to: language,
    text,
    token: credentials.token,
    key: credentials.key,
  });
  const response = await fetch(
    `https://www.bing.com/ttranslatev3?isVertical=1&IG=${credentials.ig}&IID=.1`,
    {
      method: 'POST',
      headers: {
        'user-agent': UA,
        'content-type': 'application/x-www-form-urlencoded',
        referer: 'https://www.bing.com/translator',
      },
      body,
    },
  );
  if (!response.ok) {
    await loadCredentials();
    throw new Error(`translate ${response.status}`);
  }
  const json = await response.json();
  const out = json?.[0]?.translations?.[0]?.text;
  if (typeof out !== 'string') throw new Error('unexpected translation payload');
  return out;
}

// A translated part is rejected when it is empty, still fully English, or when a
// word has been half-translated into mixed script (for example "అlgeరిథం").
function problemsWith(source, translated) {
  const issues = [];
  const out = String(translated ?? '').trim();
  if (!out) return ['empty'];
  if (/[A-Za-z]{3,}/.test(source) && !INDIC.test(out)) issues.push('not translated');
  if (/[A-Za-z][\u0900-\u0D7F]|[\u0900-\u0D7F][A-Za-z]/.test(out)) issues.push('mixed script');
  if (source.length > 40 && out.length < source.length * 0.4) issues.push('too short');
  const sourceWords = (source.match(/[A-Za-z]{4,}/g) ?? []).filter(
    (word) => !['HCF', 'LCM', 'Euclid'].includes(word),
  ).length;
  const latinWords = (out.match(/[A-Za-z]{4,}/g) ?? []).filter(
    (word) => !['HCF', 'LCM', 'Euclid'].includes(word),
  ).length;
  if (sourceWords >= 3 && latinWords > sourceWords * 0.5) issues.push('left in English');
  return issues;
}

function splitTranslation(text, expected) {
  const parts = text.split(/\s*###\s*/).map((part) => part.trim());
  return parts.length === expected ? parts : null;
}

async function translateParts(parts, language) {
  const attempt = async () => {
    const text = await translateOnce(parts.join(SEP), language);
    const split = splitTranslation(text, parts.length);
    if (!split) return { split: null, issues: ['wrong block count'] };
    const issues = split.flatMap((part, index) => problemsWith(parts[index], part));
    return { split, issues };
  };

  let best = null;
  for (let tries = 0; tries < 3; tries++) {
    try {
      const result = await attempt();
      if (!best || (best.issues?.length ?? 99) > result.issues.length) best = result;
      if (result.split && !result.issues.length) return result.split;
    } catch (error) {
      best = best ?? { split: null, issues: [String(error)] };
      await new Promise((resolve) => setTimeout(resolve, 500 * (tries + 1)));
    }
  }

  // Fall back to one request per part, which is slower but recovers a block
  // that the block-level attempt kept mangling.
  const single = [];
  for (const part of parts) {
    let translated = '';
    for (let tries = 0; tries < 3; tries++) {
      try {
        translated = await translateOnce(part, language);
        if (!problemsWith(part, translated).length) break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 400 * (tries + 1)));
      }
    }
    single.push(translated.trim() || part);
  }
  return single;
}

// Words that are deliberately left in English because they are acronyms the
// chapter itself uses in every language.
const ALLOWED_LATIN = new Set(['HCF', 'LCM', 'Euclid']);

function leftoverLatin(source, translated) {
  const out = String(translated ?? '');
  const words = out.match(/\b[A-Za-z]{4,}\b/g) ?? [];
  return words.filter((word) => !ALLOWED_LATIN.has(word) && !/^[A-Z]{2,}$/.test(word));
}

// Strings the machine translation garbled (mixed script or a half-translated
// Kannada/Telugu word). Keyed by language | concept id | position in the parts
// list, and applied after every run so a rebuild keeps the correction.
const MANUAL_FIXES = {
  'te|k10_real_1_algorithm|0':
    'ప్రతి భాగహారాన్ని a = bq + r గా రాయవచ్చు; ఇక్కడ శేషం r, b కంటే చిన్నది మరియు ఎప్పుడూ ఋణాత్మకం కాదు. యూక్లిడ్ భాగహార నియమం అదే అడుగును పునరావృతం చేస్తుంది: శేషం 0 అయ్యే వరకు (a, b) స్థానంలో (b, r) రాస్తాము.',
  'te|k10_circle_4_angle_between|1':
    'స్పర్శరేఖలు ఒకదానికొకటి లంబంగా ఉంటే కేంద్ర కోణం కూడా 90° అవుతుంది, మరియు వ్యాసార్థాలు స్పర్శరేఖల పొడవులకు సమానమైతే చతుర్భుజం ఒక చతురస్రం అవుతుంది.',
  'kn|k10_circle_6_secant_relation|0':
    'ಒಂದೇ ಬಾಹ್ಯ ಬಿಂದು P ಯಿಂದ ಎಳೆದ ಸ್ಪರ್ಶಕ PA ಮತ್ತು ವೃತ್ತವನ್ನು B ಹಾಗೂ C ನಲ್ಲಿ ಛೇದಿಸುವ ಛೇದಕಗಳು PA² = PB × PC ಆಗಿರುತ್ತವೆ. ಇಲ್ಲಿ PB ವೃತ್ತದ ಹೊರಗಿನ ಭಾಗ ಮತ್ತು PC ಪೂರ್ಣ ಛೇದಕ.',
  'kn|k10_circle_7_chord|0':
    'ಕೇಂದ್ರ O ನಿಂದ ಜ್ಯಾ AB ಗೆ OM ಲಂಬವಾಗಿ ಎಳೆಯಿರಿ. ಆಗ AM = MB, ಮತ್ತು OMA ತ್ರಿಭುಜವು ಲಂಬಕೋನ ಹೊಂದಿದೆ, ಆದ್ದರಿಂದ r² = OM² + (AB/2)².',
};

function applyManualFixes(cache) {
  for (const [key, value] of Object.entries(MANUAL_FIXES)) {
    const [language, conceptId, index] = key.split('|');
    const cached = cache[`${language}|${conceptId}`];
    if (Array.isArray(cached) && Number(index) < cached.length) cached[Number(index)] = value;
  }
}

// A block translation can leave a single English word behind ("only primes are
// used"). Re-translate just those strings until the word is gone.
async function repairCache(cache) {
  const jobs = [];
  for (const concepts of Object.values(TOPIC_CONCEPTS)) {
    for (const concept of concepts) {
      const parts = partsFor(concept);
      for (const language of ALL_LANGUAGES) {
        const key = `${language}|${concept.id}`;
        const cached = cache[key];
        if (!Array.isArray(cached)) continue;
        cached.forEach((value, index) => {
          if (index < parts.length && leftoverLatin(parts[index], value).length) {
            jobs.push({ key, index, language, source: parts[index] });
          }
        });
      }
    }
  }
  if (!jobs.length) return 0;
  console.log(`repairing ${jobs.length} strings with an English word left in`);
  const queue = jobs.slice();
  let fixed = 0;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (;;) {
        const job = queue.shift();
        if (!job) return;
        for (let tries = 0; tries < 4; tries++) {
          try {
            const out = (await translateOnce(job.source, job.language)).trim();
            if (out && !leftoverLatin(job.source, out).length) {
              cache[job.key][job.index] = out;
              fixed += 1;
              break;
            }
          } catch {
            await new Promise((resolve) => setTimeout(resolve, 300 * (tries + 1)));
          }
        }
      }
    }),
  );
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
  console.log(`repaired ${fixed}/${jobs.length} strings`);
  return fixed;
}

function partsFor(concept) {
  const parts = [...concept.explain, ...concept.keyPoints];
  if (concept.example) parts.push(concept.example.problem, ...concept.example.work, concept.example.answer);
  return parts;
}

function rebuild(concept, parts) {
  const explain = concept.explain.map((_, index) => parts[index]);
  const keyPoints = concept.keyPoints.map((_, index) => parts[concept.explain.length + index]);
  let example = null;
  if (concept.example) {
    const start = concept.explain.length + concept.keyPoints.length;
    example = {
      problem: parts[start],
      work: concept.example.work.map((_, index) => parts[start + 1 + index]),
      answer: parts[start + concept.example.work.length + 1],
    };
  }
  return { explain, keyPoints, example };
}

function writeChapterFiles(cache) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const exports = [];
  Object.entries(TOPIC_CONCEPTS).forEach(([chapterId, concepts], position) => {
    const file = `ap10-ch${String(position + 1).padStart(2, '0')}`;
    const ident = `CH${String(position + 1).padStart(2, '0')}`;
    const lines = [
      '// GENERATED by scripts/gen-topic-i18n.mjs — do not edit by hand.',
      '// Translated reader content for chapter ' + (position + 1) + ' (' + chapterId + ').',
      "import type { ConceptI18n } from '../i18n-types.ts';",
      '',
      `export const ${ident}: Record<string, Record<string, ConceptI18n>> = {`,
    ];
    for (const language of ALL_LANGUAGES) {
      const entries = concepts
        .map((concept) => {
          const parts = cache[`${language}|${concept.id}`];
          if (!Array.isArray(parts)) return null;
          const content = rebuild(concept, parts);
          return `    ${JSON.stringify(concept.id)}: ${JSON.stringify(content)},`;
        })
        .filter(Boolean);
      lines.push(`  ${language}: {`);
      lines.push(...entries);
      lines.push('  },');
    }
    lines.push('};');
    lines.push('');
    fs.writeFileSync(path.join(OUT_DIR, `${file}.ts`), lines.join('\n'));
    exports.push({ chapterId, file, ident });
  });

  const index = [
    '// GENERATED by scripts/gen-topic-i18n.mjs — do not edit by hand.',
    "import type { ConceptI18n } from '../i18n-types.ts';",
    ...exports.map(({ file, ident }) => `import { ${ident} } from './${file}.ts';`),
    '',
    '// One table per interface language: concept id → translated reader content.',
    'export const TOPIC_I18N: Record<string, Record<string, ConceptI18n>> = {',
    ...['hi', 'kn', 'te', 'ta'].map(
      (language) =>
        `  ${language}: {\n${exports.map(({ ident }) => `    ...${ident}.${language},`).join('\n')}\n  },`,
    ),
    '};',
    '',
  ];
  fs.writeFileSync(path.join(OUT_DIR, 'index.ts'), index.join('\n'));
  return exports;
}

async function main() {
  const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {};
  await repairCache(cache);
  applyManualFixes(cache);
  const tasks = [];
  for (const [chapterId, concepts] of Object.entries(TOPIC_CONCEPTS)) {
    for (const concept of concepts) {
      const parts = partsFor(concept);
      for (const language of languages) {
        const key = `${language}|${concept.id}`;
        const cached = cache[key];
        if (Array.isArray(cached) && cached.length === parts.length && cached.every(Boolean)) continue;
        tasks.push({ key, language, chapterId, concept, parts });
      }
    }
  }
  const queue = limit ? tasks.slice(0, limit) : tasks;
  console.log(`${queue.length} to translate (${tasks.length - queue.length} cached)`);

  let done = 0;
  let failed = 0;
  const workers = Array.from({ length: 6 }, async () => {
    for (;;) {
      const task = queue.shift();
      if (!task) return;
      try {
        const parts = await translateParts(task.parts, task.language);
        cache[task.key] = parts;
        done += 1;
      } catch (error) {
        failed += 1;
        console.error('FAILED', task.key, String(error));
      }
      if ((done + failed) % 10 === 0) {
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
        console.log(`${done + failed}/${done + failed + queue.length} done, ${failed} failed`);
      }
    }
  });
  await Promise.all(workers);
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
  const exports = writeChapterFiles(cache);
  console.log(`wrote ${exports.length} chapter files, ${done} new translations, ${failed} failed`);
}

await main();
