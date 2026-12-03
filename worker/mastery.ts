import type { MasteryStatus } from '../shared/types.ts';

// Evidence thresholds. A concept is only ever called "strong" after at least
// two independent correct answers; a single attempt can never certify mastery.

export interface MasteryInput {
  attempts: number;
  correct: number;
  distinctQuestions: number;
}

export interface MasteryOutcome {
  status: MasteryStatus;
  masteryPercent: number | null;
  accuracy: number | null;
  confidence: number;
}

export function computeMastery({ attempts, correct, distinctQuestions }: MasteryInput): MasteryOutcome {
  if (attempts <= 0) {
    return { status: 'unassessed', masteryPercent: null, accuracy: null, confidence: 0 };
  }
  const accuracy = correct / attempts;
  const confidence = Math.min(1, 0.25 + 0.2 * attempts + 0.1 * Math.max(0, distinctQuestions - 1));
  if (attempts === 1 && correct === 1) {
    return { status: 'practice', masteryPercent: null, accuracy, confidence: 0.3 };
  }
  const masteryPercent = attempts >= 2 ? Math.round(accuracy * 100) : null;
  let status: MasteryStatus;
  if (correct >= 2 && accuracy >= 0.75) status = 'strong';
  else if (accuracy >= 0.4) status = 'practice';
  else status = 'gap';
  return { status, masteryPercent, accuracy, confidence: Number(confidence.toFixed(2)) };
}

export function statusLabel(status: MasteryStatus): string {
  switch (status) {
    case 'strong':
      return 'Demonstrated understanding';
    case 'practice':
      return 'Needs practice';
    case 'gap':
      return 'Significant difficulty';
    default:
      return 'Not yet assessed';
  }
}
