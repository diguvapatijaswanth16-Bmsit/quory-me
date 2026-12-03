import type { SeedChapter } from './curriculum.ts';
import { TOPIC_I18N } from './topics/i18n/index.ts';
import { CHAPTERS_AP10 } from './curriculum-ap10.ts';
import { CHAPTER_TEXT } from './topics-ap10-chapter-text.ts';
import type { L4, TopicConceptSeed, TopicExample } from './topics-ap10-seed.ts';
import { TOPIC_CONCEPTS } from './topics/concepts.ts';

// ---------------------------------------------------------------------------
// "Learn topics" — a readable walk through every chapter of the AP Board
// Class 10 mathematics syllabus.
//
// The foundation lessons are short and diagnostic-driven. This section is the
// other way round: every chapter of the textbook, and inside it every concept
// (about ten per chapter), explained slowly and in plain words, with the key
// points and one worked example. Nothing here awards XP or changes mastery; it
// is reading material that links out to the matching lesson where one exists.
//
// The concept content lives in worker/topics/ap10-ch01.ts … ap10-ch14.ts so
// each chapter stays a manageable file. Concept ids use the k10_ namespace and
// never collide with the graded t10_ ids.
// ---------------------------------------------------------------------------

export type TopicLanguage = 'hi' | 'kn' | 'te' | 'ta';
export const TOPIC_LANGUAGES: TopicLanguage[] = ['hi', 'kn', 'te', 'ta'];

export interface TopicConceptView {
  id: string;
  name: string;
  idea: string;
  minutes: number;
  lessonId: string | null;
  explain: string[];
  keyPoints: string[];
  example: TopicExample | null;
  translations: Record<
    TopicLanguage,
    { name: string; idea: string; explain: string[]; keyPoints: string[]; example: TopicExample | null }
  >;
}

export interface TopicView {
  id: string;
  number: number;
  name: string;
  description: string;
  tagline: string;
  overview: string;
  names: Record<TopicLanguage, string>;
  texts: Record<TopicLanguage, { tagline: string; overview: string }>;
  concepts: TopicConceptView[];
}

const CHAPTER_TAGLINES: Record<string, string> = {
  ch10_real: 'Every number has a structure — find it and the rest becomes easy.',
  ch10_sets: 'Collect things clearly, then count them without double-counting.',
  ch10_poly: 'Where the curve meets the x-axis is where the algebra speaks.',
  ch10_lin2: 'Two lines, three possibilities, one clear method.',
  ch10_quad: 'One formula solves every quadratic — factorising is just the fast lane.',
  ch10_prog: 'Patterns that grow by a constant step can be summed in one line.',
  ch10_coord: 'Turn geometry into arithmetic with coordinates.',
  ch10_sim: 'Same shape, different size — and the ratios tell you everything.',
  ch10_circle: 'A tangent touches once, and the radius makes a right angle.',
  ch10_mens: 'Open the solid, see the flat shapes, then measure.',
  ch10_trig: 'Ratios of sides, not mysterious functions.',
  ch10_trigapp: 'Draw the triangle and the height appears.',
  ch10_prob: 'Count carefully, and probability becomes arithmetic.',
  ch10_stats: 'Summarise a whole class of data with three numbers.',
};

const CHAPTER_OVERVIEWS: Record<string, string> = {
  ch10_real:
    'Real Numbers starts from the division you already know and turns it into a tool for HCF, LCM and irrational numbers. It is the grammar of the whole Class 10 syllabus.',
  ch10_sets:
    'Sets give you a clean language for grouping objects. The counting rules you learn here return in probability and statistics.',
  ch10_poly:
    'Polynomials connect expressions, factors and graphs. The zero–coefficient formulas are used again in quadratic equations.',
  ch10_lin2:
    'A pair of linear equations describes two conditions at once. Graphs show what is happening; substitution and elimination compute it exactly.',
  ch10_quad:
    'Quadratic equations appear in geometry, mensuration and word problems. Factorisation is quick when it works; the formula always works.',
  ch10_prog:
    'Progressions turn long lists into two formulas. Recognise the common difference and most questions become substitution.',
  ch10_coord:
    'Coordinate geometry uses algebra to measure distance, divide segments and find area. Every formula comes from a right triangle.',
  ch10_sim:
    'Similar triangles link side lengths, angles and areas. The proportionality theorem and the similarity tests are the working tools.',
  ch10_circle:
    'Circles bring together tangents, secants and right triangles. One perpendicular fact unlocks most of the chapter.',
  ch10_mens:
    'Mensuration is careful bookkeeping of area and volume. Know which length belongs in each formula and the rest is arithmetic.',
  ch10_trig:
    'Trigonometry starts with three ratios in a right triangle. The identities then let you simplify expressions without measuring anything.',
  ch10_trigapp:
    'Applications of trigonometry turn real situations into right triangles. The skill is choosing the correct ratio, not memorising more formulas.',
  ch10_prob:
    'Probability measures how likely an event is. Most questions reduce to counting favourable and total outcomes correctly.',
  ch10_stats:
    'Statistics turns long tables into a mean, a median and a mode. Grouped-data formulas are the same ideas with frequencies.',
};

const CHAPTER_NAMES: Record<string, Record<TopicLanguage, string>> = {
  ch10_real: { hi: 'वास्तविक संख्याएँ', kn: 'ವಾಸ್ತವ ಸಂಖ್ಯೆಗಳು', te: 'వాస్తవ సంఖ్యలు', ta: 'மெய் எண்கள்' },
  ch10_sets: { hi: 'समुच्चय', kn: 'ಸಮುಚ್ಚಯಗಳು', te: 'సమితులు', ta: 'கணங்கள்' },
  ch10_poly: { hi: 'बहुपद', kn: 'ಬಹುಪದಗಳು', te: 'బహుపదులు', ta: 'பல்லுறுப்புக்கோவைகள்' },
  ch10_lin2: {
    hi: 'दो चरों वाले रैखिक समीकरण युग्म',
    kn: 'ಎರಡು ಚರಗಳಲ್ಲಿನ ರೇಖೀಯ ಸಮೀಕರಣಗಳ ಜೋಡಿ',
    te: 'రెండు చరరాశులలో రేఖీయ సమీకరణాల జత',
    ta: 'இரு மாறிகளில் அமைந்த நேரியல் சமன்பாடுகளின் இணை',
  },
  ch10_quad: { hi: 'द्विघात समीकरण', kn: 'ದ್ವಿಘಾತ ಸಮೀಕರಣಗಳು', te: 'వర్గ సమీకరణాలు', ta: 'இருபடிச் சமன்பாடுகள்' },
  ch10_prog: { hi: 'श्रेढ़ियाँ', kn: 'ಶ್ರೇಢಿಗಳು', te: 'శ్రేఢులు', ta: 'தொடர்கள்' },
  ch10_coord: { hi: 'निर्देशांक ज्यामिति', kn: 'ನಿರ್ದೇಶಾಂಕ ರೇಖಾಗಣಿತ', te: 'నిరూపక జ్యామితి', ta: 'ஆய வடிவியல்' },
  ch10_sim: { hi: 'समरूप त्रिभुज', kn: 'ಸಮರೂಪ ತ್ರಿಭುಜಗಳು', te: 'సరూప త్రిభుజాలు', ta: 'ஒத்த முக்கோணங்கள்' },
  ch10_circle: {
    hi: 'वृत्त पर स्पर्श रेखाएँ और छेदक रेखाएँ',
    kn: 'ವೃತ್ತಕ್ಕೆ ಸ್ಪರ್ಶಕ ಮತ್ತು ಛೇದಕ ರೇಖೆಗಳು',
    te: 'వృత్తానికి స్పర్శరేఖలు మరియు ఛేదరేఖలు',
    ta: 'வட்டத்திற்குத் தொடுகோடுகளும் வெட்டுகோடுகளும்',
  },
  ch10_mens: { hi: 'क्षेत्रमिति', kn: 'ಕ್ಷೇತ್ರಗಣಿತ', te: 'క్షేత్రమితి', ta: 'அளவியல்' },
  ch10_trig: { hi: 'त्रिकोणमिति', kn: 'ತ್ರಿಕೋನಮಿತಿ', te: 'త్రికోణమితి', ta: 'முக்கோணவியல்' },
  ch10_trigapp: {
    hi: 'त्रिकोणमिति के अनुप्रयोग',
    kn: 'ತ್ರಿಕೋನಮಿತಿಯ ಅನ್ವಯಗಳು',
    te: 'త్రికోణమితి అనువర్తనాలు',
    ta: 'முக்கோணவியலின் பயன்பாடுகள்',
  },
  ch10_prob: { hi: 'प्रायिकता', kn: 'ಸಂಭವನೀಯತೆ', te: 'సంభావ్యత', ta: 'நிகழ்தகவு' },
  ch10_stats: { hi: 'सांख्यिकी', kn: 'ಸಂಖ್ಯಾಶಾಸ್ತ್ರ', te: 'గణాంకశాస్త్రం', ta: 'புள்ளியியல்' },
};

const toL4 = (values: L4, index: number) => values[index] ?? values[0];

function conceptView(concept: TopicConceptSeed): TopicConceptView {
  const translations = Object.fromEntries(
    TOPIC_LANGUAGES.map((language, index) => {
      // The whole reader switches language: explanation, key points and the
      // worked example come from the generated tables, falling back to the
      // English source if a translation is ever missing.
      const translated = TOPIC_I18N[language]?.[concept.id];
      return [
        language,
        {
          name: toL4(concept.names, index),
          idea: toL4(concept.ideas, index),
          explain: translated?.explain ?? concept.explain,
          keyPoints: translated?.keyPoints ?? concept.keyPoints,
          example: translated?.example ?? concept.example,
        },
      ];
    }),
  ) as TopicConceptView['translations'];
  return {
    id: concept.id,
    name: concept.name,
    idea: concept.idea,
    minutes: 6,
    lessonId: concept.lessonConceptId ? `les_${concept.lessonConceptId}` : null,
    explain: concept.explain,
    keyPoints: concept.keyPoints,
    example: concept.example,
    translations,
  };
}

export const TOPICS_AP10: TopicView[] = CHAPTERS_AP10.map((chapter: SeedChapter, index) => {
  const texts = CHAPTER_TEXT[chapter.id];
  const localised = Object.fromEntries(
    TOPIC_LANGUAGES.map((language, position) => [
      language,
      {
        tagline: texts ? toL4(texts.tagline, position) : CHAPTER_TAGLINES[chapter.id] ?? chapter.description,
        overview: texts ? toL4(texts.overview, position) : CHAPTER_OVERVIEWS[chapter.id] ?? chapter.description,
      },
    ]),
  ) as Record<TopicLanguage, { tagline: string; overview: string }>;
  return {
    id: chapter.id,
    number: index + 1,
    name: chapter.name,
    description: chapter.description,
    tagline: CHAPTER_TAGLINES[chapter.id] ?? chapter.description,
    overview: CHAPTER_OVERVIEWS[chapter.id] ?? chapter.description,
    names: CHAPTER_NAMES[chapter.id] ?? { hi: chapter.name, kn: chapter.name, te: chapter.name, ta: chapter.name },
    texts: localised,
    concepts: (TOPIC_CONCEPTS[chapter.id] ?? []).map(conceptView),
  };
});

export const TOPIC_BY_CHAPTER: Record<string, TopicView> = Object.fromEntries(TOPICS_AP10.map((topic) => [topic.id, topic]));
