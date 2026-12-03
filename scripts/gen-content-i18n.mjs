#!/usr/bin/env node
// Generates the translated curriculum prose used by the whole student app:
// chapter names and descriptions, concept names and summaries, foundation
// lesson bodies, and every diagnostic/quiz prompt, hint, option, explanation
// and misconception sentence.
//
// The React components and the Worker stay in English (one source of truth).
// The interface layer (src/lib/interface-i18n.ts) matches rendered text against
// the tables written here, so a student who picks Telugu sees the chapter
// description, the question and the feedback in Telugu too — not only the
// "Learn topics" reader.
//
// Usage:
//   node scripts/gen-content-i18n.mjs            # all four languages
//   node scripts/gen-content-i18n.mjs te         # one language
//   LIMIT=20 node scripts/gen-content-i18n.mjs te # first few batches (smoke test)
//   COUNT=1 node scripts/gen-content-i18n.mjs    # only report how much there is
//
// Results are cached in /tmp so a re-run only fetches what is missing, and the
// per-language JSON is written to public/i18n/ so it is fetched on demand
// instead of bloating the JavaScript bundle.
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTERS, CONCEPTS, QUESTIONS } from '../worker/curriculum.ts';
import { CHAPTERS_AP10, CONCEPTS_AP10 } from '../worker/curriculum-ap10.ts';
import { QUESTIONS_AP10 } from '../worker/questions-ap10.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'i18n');
const CACHE_FILE = '/tmp/content-i18n-cache.json';
const SEP = '\n###\n';
const ALL_LANGUAGES = ['hi', 'kn', 'te', 'ta'];
const requested = process.argv.slice(2).filter((value) => ALL_LANGUAGES.includes(value));
const languages = requested.length ? requested : ALL_LANGUAGES;
const limit = Number(process.env.LIMIT ?? 0);
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const INDIC = /[\u0900-\u097F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/;

// ---------------------------------------------------------------------------
// Collect every English string a student can read in the learning flows.
// ---------------------------------------------------------------------------
const strings = new Set();
const add = (value) => {
  if (typeof value !== 'string') return;
  const text = value.trim();
  if (text.length < 2) return;
  // Pure mathematics ("7x", "−1/4", "0.35") needs no translation.
  if (!/[A-Za-z]{2,}/.test(text)) return;
  strings.add(text);
};

function collectLesson(lesson) {
  add(lesson.title);
  const body = lesson.body ?? {};
  add(body.intro);
  add(body.bigIdea);
  for (const step of body.steps ?? []) add(step.title), add(step.detail);
  for (const example of body.examples ?? []) {
    add(example.problem);
    for (const line of example.work ?? []) add(line);
    add(example.answer);
  }
  for (const pitfall of body.pitfalls ?? []) add(pitfall);
  for (const item of body.practice ?? []) add(item.prompt), add(item.explanation);
}

function collectQuestions(list) {
  for (const question of list) {
    add(question.prompt);
    add(question.help);
    for (const option of question.options ?? []) add(option.label);
    add(question.explanation);
    for (const rule of question.misconceptions ?? []) {
      add(rule.misconception);
      add(rule.explanation);
    }
  }
}

for (const chapter of [...CHAPTERS, ...CHAPTERS_AP10]) {
  add(chapter.name);
  add(chapter.description);
}
for (const concept of [...CONCEPTS, ...CONCEPTS_AP10]) {
  add(concept.name);
  add(concept.summary);
  collectLesson(concept.lesson);
}
collectQuestions(QUESTIONS);
collectQuestions(QUESTIONS_AP10);

const SOURCES = [...strings];
console.log(`${SOURCES.length} English content strings to translate`);
if (process.env.COUNT) process.exit(0);

// ---------------------------------------------------------------------------
// Bing translator client (same public endpoint as the topics generator).
// ---------------------------------------------------------------------------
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

function problemWith(source, translated) {
  const out = String(translated ?? '').trim();
  if (!out) return 'empty';
  if (/[A-Za-z]{3,}/.test(source) && !INDIC.test(out)) return 'not translated';
  if (/[A-Za-z][\u0900-\u0D7F]|[\u0900-\u0D7F][A-Za-z]/.test(out)) return 'mixed script';
  if (/###/.test(out)) return 'separator kept';
  return null;
}

// A block of strings is sent in one request; if the block count comes back
// wrong, each string is fetched on its own.
async function translateBatch(batch, language) {
  const attempt = async () => {
    const joined = batch.join(SEP);
    const text = await translateOnce(joined, language);
    const parts = text.split(/\s*###\s*/).map((part) => part.trim());
    if (parts.length !== batch.length) return null;
    if (parts.some((part, index) => problemWith(batch[index], part))) return null;
    return parts;
  };
  for (let tries = 0; tries < 3; tries++) {
    try {
      const parts = await attempt();
      if (parts) return parts;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 400 * (tries + 1)));
    }
  }
  const singles = [];
  for (const source of batch) {
    let out = '';
    for (let tries = 0; tries < 3; tries++) {
      try {
        const candidate = (await translateOnce(source, language)).trim();
        if (!problemWith(source, candidate)) {
          out = candidate;
          break;
        }
        if (!out) out = candidate;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 300 * (tries + 1)));
      }
    }
    singles.push(out || source);
  }
  return singles;
}

function batchesFor(list) {
  const batches = [];
  let current = [];
  let size = 0;
  for (const text of list) {
    if (current.length && (size + text.length > 2200 || current.length >= 10)) {
      batches.push(current);
      current = [];
      size = 0;
    }
    current.push(text);
    size += text.length;
  }
  if (current.length) batches.push(current);
  return batches;
}

async function main() {
  const cache = fs.existsSync(CACHE_FILE) ? JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) : {};
  let pending = [];
  for (const language of languages) {
    const table = cache[language] ?? {};
    const missing = SOURCES.filter((source) => !table[source]);
    pending.push({ language, missing });
  }
  const queue = [];
  for (const { language, missing } of pending) {
    for (const batch of batchesFor(missing)) queue.push({ language, batch });
  }
  const work = limit ? queue.slice(0, limit) : queue;
  console.log(`${work.length} batches to translate (${pending.reduce((sum, item) => sum + item.missing.length, 0)} strings missing)`);

  let done = 0;
  let failed = 0;
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (;;) {
        const job = work.shift();
        if (!job) return;
        try {
          const parts = await translateBatch(job.batch, job.language);
          cache[job.language] = cache[job.language] ?? {};
          job.batch.forEach((source, index) => {
            if (parts[index]) cache[job.language][source] = parts[index];
          });
          done += 1;
        } catch (error) {
          failed += 1;
          console.error('FAILED', job.language, job.batch[0].slice(0, 40), String(error));
        }
        if ((done + failed) % 5 === 0) {
          fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));
          console.log(`${done + failed}/${done + failed + work.length} batches done, ${failed} failed`);
        }
      }
    }),
  );
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache));

  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const language of languages) {
    const table = cache[language] ?? {};
    const out = {};
    for (const source of SOURCES) if (table[source]) out[source] = table[source];
    fs.writeFileSync(path.join(OUT_DIR, `content-${language}.json`), JSON.stringify(out));
    console.log(`${language}: ${Object.keys(out).length}/${SOURCES.length} strings written`);
  }
  console.log(`done: ${done} batches, ${failed} failed`);
}

await main();
