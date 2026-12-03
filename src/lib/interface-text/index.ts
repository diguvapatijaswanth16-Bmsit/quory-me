import type { LanguageCode } from '../languages';
import { HI } from './hi';
import { KN } from './kn';
import { TE } from './te';
import { TA } from './ta';
import { EXTRA_HI } from './extra-hi';
import { EXTRA_KN } from './extra-kn';
import { EXTRA_TE } from './extra-te';
import { EXTRA_TA } from './extra-ta';
import { FRAGMENTS } from './fragments';
import { NAMES_AP10 } from './names-ap10';
import { NAMES_EXTRA } from './names-extra';
import { BADGE_TEXT } from './badges';
import { LESSON_TITLES } from './lesson-titles';
import type { L4Names } from './names-types';

// English is the source language written directly in the components, so it needs
// no table. Each other language maps those exact interface phrases, and the
// extra tables complete the coverage of every student page.
//
// Chapter, concept and badge names come from the curriculum, not from the
// components, so they get their own tables (names-ap10 is generated from the
// topic data). Placing them first means an interface phrase of the same text
// still wins, while a lone chapter or concept heading is translated.
const NAMES: Record<string, L4Names> = { ...NAMES_AP10, ...NAMES_EXTRA, ...LESSON_TITLES };

const nameTable = (language: 'hi' | 'kn' | 'te' | 'ta'): Record<string, string> =>
  Object.fromEntries(Object.entries(NAMES).map(([english, values]) => [english, values[language]]));

export const INTERFACE_TEXT: Record<LanguageCode, Record<string, string>> = {
  en: {},
  hi: { ...nameTable('hi'), ...BADGE_TEXT.hi, ...HI, ...EXTRA_HI, ...FRAGMENTS.hi },
  kn: { ...nameTable('kn'), ...BADGE_TEXT.kn, ...KN, ...EXTRA_KN, ...FRAGMENTS.kn },
  te: { ...nameTable('te'), ...BADGE_TEXT.te, ...TE, ...EXTRA_TE, ...FRAGMENTS.te },
  ta: { ...nameTable('ta'), ...BADGE_TEXT.ta, ...TA, ...EXTRA_TA, ...FRAGMENTS.ta },
};

// Chapter, concept and badge names, used to translate names that appear inside
// a longer sentence (for example “6 of 12 concepts in “Real Numbers””).
export const INTERFACE_NAMES: Record<LanguageCode, Record<string, string>> = {
  en: {},
  hi: nameTable('hi'),
  kn: nameTable('kn'),
  te: nameTable('te'),
  ta: nameTable('ta'),
};
