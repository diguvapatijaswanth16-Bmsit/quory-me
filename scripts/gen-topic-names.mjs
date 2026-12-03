// Regenerates src/lib/interface-text/names-ap10.ts from the curriculum, so the
// chapter and concept names shown across the student pages stay in step with
// the "Learn topics" data. Run with: node scripts/gen-topic-names.mjs
import { writeFileSync } from 'node:fs';
import { CONCEPTS_AP10 } from '../worker/curriculum-ap10.ts';
import { AP10_CONCEPT_TEXT } from '../worker/ap10-i18n.ts';
import { TOPICS_AP10 } from '../worker/topics-ap10.ts';

const languages = ['hi', 'kn', 'te', 'ta'];
const entries = [];

for (const topic of TOPICS_AP10) {
  entries.push(
    `  ${JSON.stringify(topic.name)}: { ${languages.map((language) => `${language}: ${JSON.stringify(topic.names[language])}`).join(', ')} },`,
  );
}

for (const concept of CONCEPTS_AP10) {
  entries.push(
    `  ${JSON.stringify(concept.name)}: { ${languages
      .map((language) => `${language}: ${JSON.stringify(AP10_CONCEPT_TEXT[language][concept.id].name)}`)
      .join(', ')} },`,
  );
}

const body = `import type { L4Names } from './names-types';

// Auto-generated from worker/curriculum-ap10.ts, worker/ap10-i18n.ts and
// worker/topics-ap10.ts, so the chapter and concept names shown across the
// student pages always match the topic reader. Regenerate with
// scripts/gen-topic-names.mjs rather than editing by hand.
export const NAMES_AP10: Record<string, L4Names> = {
${entries.join('\n')}
};
`;

writeFileSync(new URL('../src/lib/interface-text/names-ap10.ts', import.meta.url), body);
console.log(`wrote ${entries.length} names`);
