// ---------------------------------------------------------------------------
// Content model for the "Learn topics" reader.
//
// The reader is deliberately separate from the diagnostic curriculum: a
// chapter here carries the full textbook list of concepts (about ten each),
// with an easy explanation, key points and one worked example per concept.
// Concept ids live in their own `k10_` namespace so nothing here can collide
// with the graded concept ids (`t10_...`) used by lessons and diagnostics.
// When a topic concept matches a graded concept, `lessonConceptId` links to
// its foundation lesson.
// ---------------------------------------------------------------------------

// hi, kn, te, ta — the four interface languages.
export type L4 = [string, string, string, string];

export interface TopicExample {
  problem: string;
  work: string[];
  answer: string;
}

export interface TopicConceptSeed {
  id: string;
  name: string;
  names: L4;
  idea: string;
  ideas: L4;
  explain: string[];
  keyPoints: string[];
  example: TopicExample | null;
  lessonConceptId: string | null;
}

export const ex = (problem: string, work: string[], answer: string): TopicExample => ({ problem, work, answer });

export const C = (
  id: string,
  name: string,
  names: L4,
  idea: string,
  ideas: L4,
  explain: string[],
  keyPoints: string[],
  example: TopicExample | null,
  lessonConceptId: string | null = null,
): TopicConceptSeed => ({ id, name, names, idea, ideas, explain, keyPoints, example, lessonConceptId });
