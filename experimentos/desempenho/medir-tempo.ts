/**
 * RNF-09: tempo do fluxo completo de tradução no servidor (anonimizar → IA → restaurar →
 * métricas), com o prompt em produção, sem cache e sem gravar nada.
 * Cada documento gasta 1 chamada ao Gemini (2 se o modelo principal falhar).
 *
 * Rodar a partir de apps/api:
 *   node --env-file=.env -r ts-node/register/transpile-only ../../experimentos/desempenho/medir-tempo.ts doc-12 doc-04 doc-02
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SimplificationResult } from '@simplify/shared';
import { SimplifyTextUseCase } from '../../apps/api/src/application/simplify-text.use-case';
import { AIEngineStrategy } from '../../apps/api/src/domain/ai/ai-engine.strategy';
import { ClarificationContext } from '../../apps/api/src/domain/ai/clarification-context';
import { EngineSimplification } from '../../apps/api/src/domain/ai/engine-simplification';
import { TranslationCacheRepository } from '../../apps/api/src/domain/cache/translation-cache.repository';
import { GeminiEngine } from '../../apps/api/src/infrastructure/ai/gemini.engine';

/** Cache que nunca acha nada e não guarda nada: toda medição chama a IA. */
class NoCache extends TranslationCacheRepository {
  findValidByHash(): Promise<SimplificationResult | null> {
    return Promise.resolve(null);
  }
  save(): Promise<void> {
    return Promise.resolve();
  }
  deleteExpired(): Promise<number> {
    return Promise.resolve(0);
  }
}

/** Repassa para o Gemini real e anota se respondeu o modelo reserva. */
class RecordingEngine extends AIEngineStrategy {
  lastFromFallback = false;
  constructor(private readonly inner: AIEngineStrategy) {
    super();
  }
  async simplify(text: string): Promise<EngineSimplification> {
    const answer = await this.inner.simplify(text);
    this.lastFromFallback = answer.fromFallback;
    return answer;
  }
  clarify(context: ClarificationContext) {
    return this.inner.clarify(context);
  }
}

const config = {
  getOrThrow: (key: string) => {
    const value = process.env[key];
    if (value === undefined) throw new Error(`Falta ${key} no .env`);
    return value;
  },
  get: (key: string) => process.env[key],
};

(async () => {
  const engine = new RecordingEngine(new GeminiEngine(config as never));
  const useCase = new SimplifyTextUseCase(engine, new NoCache());
  const csv = join(__dirname, 'medicoes.csv');
  if (!existsSync(csv)) writeFileSync(csv, 'data;documento;caracteres;tempo_ms;modelo_reserva;erro\n');

  for (const documento of process.argv.slice(2)) {
    const text = readFileSync(join(__dirname, '..', 'corpus', `${documento}.txt`), 'utf8');
    const started = performance.now();
    let erro = '';
    try {
      await useCase.execute(text);
    } catch (error) {
      erro = error instanceof Error ? error.message.replace(/;/g, ',') : String(error);
    }
    const ms = Math.round(performance.now() - started);
    const linha = `${new Date().toISOString()};${documento};${text.length};${ms};${engine.lastFromFallback};${erro}`;
    appendFileSync(csv, linha + '\n');
    console.log(linha);
  }
})();
