// Types for the generated translations of the "Learn topics" reader content.
// scripts/gen-topic-i18n.mjs writes the tables in worker/topics/i18n/.

export type TopicLanguageKey = 'hi' | 'kn' | 'te' | 'ta';

export interface TopicExampleI18n {
  problem: string;
  work: string[];
  answer: string;
}

export interface ConceptI18n {
  explain: string[];
  keyPoints: string[];
  example: TopicExampleI18n | null;
}
