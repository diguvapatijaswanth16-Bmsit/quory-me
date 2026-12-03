// Supported tutor languages and language resolution.
//
// The student's saved language is the default. If the message is written in a
// supported Indian script, that language wins: the tutor replies in the language
// the student actually used. Text in Latin script keeps the saved preference, so
// a student who chose Hindi still gets Hindi for short English prompts.

export type LanguageCode = 'en' | 'hi' | 'kn' | 'te' | 'ta';

export const LANGUAGES: { code: LanguageCode; name: string; native: string }[] = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
];

export function isLanguage(value: unknown): value is LanguageCode {
  return typeof value === 'string' && LANGUAGES.some((language) => language.code === value);
}

export function languageName(code: LanguageCode): string {
  return LANGUAGES.find((language) => language.code === code)?.name ?? 'English';
}

export function languageNativeName(code: LanguageCode): string {
  return LANGUAGES.find((language) => language.code === code)?.native ?? 'English';
}

/** Detect a supported language from the script the student typed. */
export function detectLanguage(text: string): LanguageCode | null {
  const sample = text.slice(0, 600);
  if (/[\u0900-\u097F]/.test(sample)) return 'hi';
  if (/[\u0C80-\u0CFF]/.test(sample)) return 'kn';
  if (/[\u0C00-\u0C7F]/.test(sample)) return 'te';
  if (/[\u0B80-\u0BFF]/.test(sample)) return 'ta';
  return null;
}

/**
 * The language the reply must be written in: the language the student just used
 * when it is a supported one, otherwise their saved preference.
 */
export function replyLanguage(message: string, preferred: string | null | undefined): LanguageCode {
  const detected = detectLanguage(message);
  if (detected) return detected;
  return isLanguage(preferred) ? preferred : 'en';
}
