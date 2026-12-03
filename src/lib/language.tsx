import { createContext, useContext } from 'react';
import type { LanguageCode } from './languages';

// The interface language chosen in the shell. Pages that show bilingual
// curriculum material (for example the AP Class 10 topics) read it directly
// instead of guessing from the document.
export const LanguageContext = createContext<LanguageCode>('en');

export function useLanguage(): LanguageCode {
  return useContext(LanguageContext);
}
