import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'fs';
import { join } from 'path';
import { SimplificationResult } from '@simplify/shared';
import { Anonymizer } from '../src/domain/anonymization/anonymizer';
import { RESPONSE_SCHEMA } from '../src/infrastructure/ai/gemini.prompt';

const EXPERIMENT_DIR = join(__dirname, '..', '..', '..', 'experimentos');
const CORPUS_DIR = join(EXPERIMENT_DIR, 'corpus');
const REGISTRO_CSV = join(EXPERIMENT_DIR, 'registro.csv');

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const VERSIONS = ['v1', 'v2'];
const DEFAULT_REPETITIONS = 3;
const MAX_ATTEMPTS = 5;
const RETRY_WAIT_MS = 15000;
const PAUSE_BETWEEN_CALLS_MS = 4000;
const TIMEOUT_MS = 120000;
const RETRYABLE_STATUS = [429, 500, 502, 503, 504];
const ANONYMIZED_CATEGORIES = ['CPF', 'CNPJ', 'RG', 'CEP', 'TELEFONE', 'EMAIL'];

interface ManifestEntry {
  id: string;
  isJuridico: boolean;
  pii: { texto: string; categoria: string }[];
}

interface GeminiCallResult {
  answerText: string;
  modelVersion: string;
  elapsedMs: number;
  attempts: number;
}

class ExperimentRunner {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(
    private readonly versions: string[],
    private readonly repetitions: number,
    private readonly onlyDocument: string | null,
  ) {
    this.apiKey = this.requiredEnv('GEMINI_API_KEY');
    this.model = this.requiredEnv('GEMINI_MODEL');
  }

  async run(): Promise<void> {
    const manifest = JSON.parse(
      readFileSync(join(CORPUS_DIR, 'manifest.json'), 'utf8'),
    ) as ManifestEntry[];

    for (const version of this.versions) {
      const prompt = readFileSync(
        join(EXPERIMENT_DIR, 'prompts', `prompt-${version}.txt`),
        'utf8',
      );
      const outputDir = join(EXPERIMENT_DIR, 'saidas', version);
      mkdirSync(outputDir, { recursive: true });

      for (const doc of manifest) {
        if (this.onlyDocument !== null && doc.id !== this.onlyDocument) {
          continue;
        }
        for (let rep = 1; rep <= this.repetitions; rep++) {
          const outputFile = join(outputDir, `${doc.id}_r${rep}.json`);
          if (existsSync(outputFile)) {
            console.log(`${version} ${doc.id} r${rep}: já existe, pulando`);
            continue;
          }
          await this.runOne(version, prompt, doc, rep, outputFile);
          await this.sleep(PAUSE_BETWEEN_CALLS_MS);
        }
      }
    }
  }

  private async runOne(
    version: string,
    prompt: string,
    doc: ManifestEntry,
    rep: number,
    outputFile: string,
  ): Promise<void> {
    const originalText = readFileSync(
      join(CORPUS_DIR, `${doc.id}.txt`),
      'utf8',
    );

    const anonymizer = new Anonymizer();
    const sentText = anonymizer.anonymize(originalText);
    const leakedPii = doc.pii
      .filter((item) => ANONYMIZED_CATEGORIES.includes(item.categoria))
      .filter((item) => sentText.includes(item.texto))
      .map((item) => item.texto);

    const call = await this.callGemini(prompt, sentText);

    let response: SimplificationResult | null = null;
    let finalResponse: SimplificationResult | null = null;
    let notes = '';
    try {
      response = JSON.parse(call.answerText) as SimplificationResult;
      finalResponse = JSON.parse(
        anonymizer.restore(JSON.stringify(response)),
      ) as SimplificationResult;
    } catch {
      notes = 'resposta não é JSON válido';
    }

    const output = {
      documento: doc.id,
      versao: version,
      repeticao: rep,
      modelo: this.model,
      modelVersion: call.modelVersion,
      temperatura: 'padrão do modelo',
      data: new Date().toISOString(),
      tempo_ms: call.elapsedMs,
      tentativas: call.attempts,
      pii_vazou: leakedPii,
      texto_enviado: sentText,
      resposta: response ?? call.answerText,
      resposta_final: finalResponse,
    };
    writeFileSync(outputFile, JSON.stringify(output, null, 2), 'utf8');

    const isJuridicoObtido = response ? String(response.isJuridico) : '';
    const e7 = response
      ? response.isJuridico === doc.isJuridico
        ? '0'
        : '1'
      : '';
    const row = [
      doc.id,
      version,
      String(rep),
      this.model,
      String(call.elapsedMs),
      String(call.attempts),
      isJuridicoObtido,
      String(leakedPii.length),
      '',
      '',
      '',
      '',
      '',
      '',
      e7,
      notes,
    ];
    appendFileSync(REGISTRO_CSV, row.join(';') + '\r\n', 'utf8');

    console.log(
      `${version} ${doc.id} r${rep}: ok (${call.elapsedMs} ms, ${call.attempts} tentativa(s))`,
    );
  }

  private async callGemini(
    prompt: string,
    text: string,
  ): Promise<GeminiCallResult> {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const start = Date.now();
      try {
        const response = await fetch(
          `${API_URL}/${this.model}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': this.apiKey,
            },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: prompt }] },
              contents: [{ role: 'user', parts: [{ text }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                responseSchema: RESPONSE_SCHEMA,
              },
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
          },
        );
        const elapsedMs = Date.now() - start;

        if (response.ok) {
          const data = (await response.json()) as {
            modelVersion?: string;
            candidates?: {
              content?: { parts?: { text?: string; thought?: boolean }[] };
            }[];
          };
          const parts = data.candidates?.[0]?.content?.parts ?? [];
          const answerText = parts
            .filter((part) => part.text && !part.thought)
            .map((part) => part.text)
            .join('');
          return {
            answerText,
            modelVersion: data.modelVersion ?? '',
            elapsedMs,
            attempts: attempt,
          };
        }

        if (!RETRYABLE_STATUS.includes(response.status)) {
          throw new Error(`HTTP ${response.status}: ${await response.text()}`);
        }
        console.log(
          `  HTTP ${response.status}, tentativa ${attempt} de ${MAX_ATTEMPTS}`,
        );
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('HTTP ')) {
          throw error;
        }
        const reason = error instanceof Error ? error.message : String(error);
        console.log(
          `  falha de conexão (${reason}), tentativa ${attempt} de ${MAX_ATTEMPTS}`,
        );
      }
      await this.sleep(RETRY_WAIT_MS * attempt);
    }
    throw new Error(`${this.model} falhou ${MAX_ATTEMPTS} vezes seguidas`);
  }

  private requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
      throw new Error(`Variável ${name} não encontrada no .env`);
    }
    return value;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

const versionArg = process.argv[2] ?? 'todas';
const repetitions = Number(process.argv[3] ?? DEFAULT_REPETITIONS);
const onlyDocument = process.argv[4] ?? null;
const versions = versionArg === 'todas' ? VERSIONS : [versionArg];

new ExperimentRunner(versions, repetitions, onlyDocument)
  .run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
