import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { ReadabilityIndex } from '../src/domain/readability/readability-index';

const EXPERIMENT_DIR = join(__dirname, '..', '..', '..', 'experimentos');
const CORPUS_DIR = join(EXPERIMENT_DIR, 'corpus');
const OUTPUTS_DIR = join(EXPERIMENT_DIR, 'saidas');
const VERSIONS = ['v1', 'v2', 'v3'];

function average(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function format(value: number | null, count: number): string {
  return value === null ? '—' : `${value.toFixed(1)} (n=${count})`;
}

const documents = readdirSync(CORPUS_DIR)
  .filter((file) => /^doc-\d+\.txt$/.test(file))
  .map((file) => file.replace('.txt', ''))
  .sort();

console.log(`documento;original;${VERSIONS.join(';')}`);
for (const doc of documents) {
  const original = ReadabilityIndex.compute(
    readFileSync(join(CORPUS_DIR, `${doc}.txt`), 'utf8'),
  );

  const columns = VERSIONS.map((version) => {
    const dir = join(OUTPUTS_DIR, version);
    if (!existsSync(dir)) {
      return format(null, 0);
    }
    const scores = readdirSync(dir)
      .filter((file) => file.startsWith(`${doc}_r`))
      .map((file) => {
        const output = JSON.parse(readFileSync(join(dir, file), 'utf8'));
        return ReadabilityIndex.compute(
          output.resposta_final.citizenTranslation ?? '',
        );
      })
      .filter((score): score is number => score !== null);
    return format(average(scores), scores.length);
  });

  console.log(
    `${doc};${original === null ? '—' : original.toFixed(1)};${columns.join(';')}`,
  );
}
