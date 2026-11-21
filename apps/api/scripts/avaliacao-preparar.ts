import { randomInt } from 'crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { SimplificationResult } from '@simplify/shared';
import { Anonymizer } from '../src/domain/anonymization/anonymizer';

const EXPERIMENT_DIR = join(__dirname, '..', '..', '..', 'experimentos');
const CORPUS_DIR = join(EXPERIMENT_DIR, 'corpus');
const OUTPUTS_DIR = join(EXPERIMENT_DIR, 'saidas');
const EVALUATION_DIR = join(EXPERIMENT_DIR, 'avaliacao');
const VERSIONS = ['v1', 'v2'];
const REPETITIONS = 3;
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const MARKER = /\[DADO_PESSOAL_\d+\]/g;

interface ManifestEntry {
  id: string;
  isJuridico: boolean;
}

interface OutputFile {
  texto_enviado: string;
  resposta: SimplificationResult;
  resposta_final: SimplificationResult;
}

interface Source {
  version: string;
  repetition: number;
}

class EvaluationPreparer {
  private readonly key: Record<string, Source> = {};
  private readonly sheetRows: string[] = [
    'codigo;documento;E1;E2;E3;E4;E5;E6;observacoes',
  ];

  run(): void {
    if (existsSync(EVALUATION_DIR)) {
      throw new Error(
        'A pasta experimentos/avaliacao já existe. Apague-a só se quiser sortear de novo (a chave atual será perdida).',
      );
    }

    const manifest = JSON.parse(
      readFileSync(join(CORPUS_DIR, 'manifest.json'), 'utf8'),
    ) as ManifestEntry[];

    for (const doc of manifest.filter((entry) => entry.isJuridico)) {
      this.prepareDocument(doc.id);
    }

    writeFileSync(
      join(EVALUATION_DIR, 'avaliacao.csv'),
      '﻿' + this.sheetRows.join('\r\n') + '\r\n',
      'utf8',
    );
    writeFileSync(
      join(EVALUATION_DIR, 'chave-NAO-ABRIR.json'),
      JSON.stringify(this.key, null, 2),
      'utf8',
    );
    console.log(
      `${Object.keys(this.key).length} saídas embaralhadas em experimentos/avaliacao`,
    );
  }

  private prepareDocument(docId: string): void {
    const sources: Source[] = [];
    for (const version of VERSIONS) {
      for (let repetition = 1; repetition <= REPETITIONS; repetition++) {
        sources.push({ version, repetition });
      }
    }
    this.shuffle(sources);

    const docDir = join(EVALUATION_DIR, docId);
    mkdirSync(docDir, { recursive: true });

    const originalText = readFileSync(join(CORPUS_DIR, `${docId}.txt`), 'utf8');
    const anonymizer = new Anonymizer();
    anonymizer.anonymize(originalText);
    const markerValues = anonymizer.getReplacements();

    sources.forEach((source, index) => {
      const code = `${docId}_${LETTERS[index]}`;
      this.key[code] = source;

      const output = JSON.parse(
        readFileSync(
          join(
            OUTPUTS_DIR,
            source.version,
            `${docId}_r${source.repetition}.json`,
          ),
          'utf8',
        ),
      ) as OutputFile;

      const sent = new Set(output.texto_enviado.match(MARKER) ?? []);
      const answer = JSON.stringify(output.resposta);
      const used = answer.match(MARKER) ?? [];
      const invented = new Set(used.filter((marker) => !sent.has(marker)));
      const missing = [...sent]
        .filter((marker) => !answer.includes(marker))
        .map((marker) => `${marker} = ${markerValues.get(marker) ?? '?'}`);

      writeFileSync(
        join(docDir, `${code}.md`),
        this.renderOutput(code, docId, output.resposta_final, missing),
        'utf8',
      );
      this.sheetRows.push(`${code};${docId};;;;;;${invented.size};`);
    });
  }

  private renderOutput(
    code: string,
    docId: string,
    result: SimplificationResult,
    missingMarkers: string[],
  ): string {
    const actions =
      result.actionsAndDeadlines.length === 0
        ? '_(lista vazia)_'
        : result.actionsAndDeadlines
            .map(
              (action) =>
                `- ${action.description} — **prazo:** ${action.deadline || '_(vazio)_'}`,
            )
            .join('\n');
    const glossary =
      result.glossary.length === 0
        ? '_(lista vazia)_'
        : result.glossary
            .map((entry) => `- **${entry.term}:** ${entry.definition}`)
            .join('\n');
    const missing =
      missingMarkers.length === 0
        ? 'Todos os dados pessoais enviados aparecem na resposta.'
        : 'Dados pessoais que o modelo não usou na resposta (avaliar se a ausência é E1):\n' +
          missingMarkers.map((item) => `- ${item}`).join('\n');

    return `# ${code}

Compare com \`corpus/${docId}.gabarito.md\`. A versão do prompt está oculta.

## Tradução Cidadã Direta

${result.citizenTranslation}

## Resumo Executivo

${result.executiveSummary}

## Ações e Prazos

${actions}

## Glossário

${glossary}

## Marcadores (verificação automática)

${missing}

## Pré-correção

_(ainda não feita)_
`;
  }

  private shuffle<T>(items: T[]): void {
    for (let i = items.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
}

new EvaluationPreparer().run();
