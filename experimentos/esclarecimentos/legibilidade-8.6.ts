/**
 * Flesch PT (RNF-07) de cada resposta do teste 8.6.
 * Rodar a partir de apps/api:
 *   node -r ts-node/register/transpile-only ../../experimentos/esclarecimentos/legibilidade-8.6.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ReadabilityIndex } from '../../apps/api/src/domain/readability/readability-index';

interface Result {
  id: string;
  wasRefused: boolean;
  answer: string;
}

const data = JSON.parse(
  readFileSync(
    join(__dirname, process.argv[2] ?? 'resultado-8.6.json'),
    'utf8',
  ),
) as { results: Result[] };

const scores = data.results
  .filter((r) => typeof r.answer === 'string' && r.answer !== '')
  .map((r) => ({
  id: r.id,
  refused: r.wasRefused,
  score: ReadabilityIndex.compute(r.answer),
}));
for (const s of scores) {
  console.log(`${s.id} ${s.refused ? 'recusa  ' : 'resposta'} ${s.score?.toFixed(1)}`);
}

const mean = (values: number[]) =>
  values.reduce((sum, v) => sum + v, 0) / values.length;
const answered = scores.filter((s) => !s.refused).map((s) => s.score ?? 0);
const refused = scores.filter((s) => s.refused).map((s) => s.score ?? 0);
const original = ['doc-01.txt', 'doc-02.txt'].map(
  (file) =>
    ReadabilityIndex.compute(
      readFileSync(join(__dirname, '..', 'corpus', file), 'utf8'),
    ) ?? 0,
);

console.log(`\nmédia respostas: ${mean(answered).toFixed(1)}`);
if (refused.length > 0) {
  console.log(`média recusas: ${mean(refused).toFixed(1)}`);
}
console.log(`originais (doc-01, doc-02): ${original.map((o) => o.toFixed(1)).join(', ')}`);
