import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  AI_DISCLAIMER,
  SimplificationResponse,
  SimplificationResult,
} from '@simplify/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { SimplifyTextUseCase } from '../application/simplify-text.use-case';
import { AIEngineUnavailableError } from '../domain/ai/ai-engine-unavailable.error';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { TranslationCacheRepository } from '../domain/cache/translation-cache.repository';
import { AI_UNAVAILABLE_MESSAGE } from './domain-error.filter';
import { SimplificationController } from './simplification.controller';

const LEGAL_ANSWER: SimplificationResult = {
  isJuridico: true,
  citizenTranslation: 'Você tem 15 dias úteis para responder.',
  executiveSummary: 'Prazo de resposta.',
  actionsAndDeadlines: [],
  glossary: [],
};

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
}

class FakeAIEngine extends AIEngineStrategy {
  answer: SimplificationResult | Error = LEGAL_ANSWER;

  simplify(): Promise<SimplificationResult> {
    return this.answer instanceof Error
      ? Promise.reject(this.answer)
      : Promise.resolve(this.answer);
  }
}

class EmptyCache extends TranslationCacheRepository {
  findValidByHash(): Promise<SimplificationResult | null> {
    return Promise.resolve(null);
  }

  save(): Promise<void> {
    return Promise.resolve();
  }
}

describe('POST /simplificacoes', () => {
  let app: INestApplication<App>;
  let engine: FakeAIEngine;

  beforeEach(async () => {
    engine = new FakeAIEngine();
    const moduleRef = await Test.createTestingModule({
      controllers: [SimplificationController],
      providers: [
        SimplifyTextUseCase,
        { provide: AIEngineStrategy, useValue: engine },
        { provide: TranslationCacheRepository, useValue: new EmptyCache() },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('devolve 200 com a simplificação, métricas e aviso', async () => {
    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .send({ text: 'O prazo para contestação é de 15 dias úteis.' })
      .expect(200);
    const body = response.body as SimplificationResponse;

    expect(body.result.citizenTranslation).toBe(
      LEGAL_ANSWER.citizenTranslation,
    );
    expect(body.metrics.originalChars).toBeGreaterThan(0);
    expect(body.aiDisclaimer).toBe(AI_DISCLAIMER);
  });

  it('devolve 400 quando o campo text não é enviado', async () => {
    await request(app.getHttpServer())
      .post('/simplificacoes')
      .send({})
      .expect(400);
  });

  it('devolve 422 com mensagem amigável para texto ilegível', async () => {
    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .send({ text: 'asdkjhaskd kjhasd' })
      .expect(422);
    const body = response.body as ErrorBody;

    expect(body.error).toBe('UNREADABLE_INPUT');
    expect(body.message).toContain('Não consegui identificar');
  });

  it('devolve 422 com mensagem amigável para conteúdo não jurídico', async () => {
    engine.answer = { ...LEGAL_ANSWER, isJuridico: false };

    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .send({ text: 'Bata os ovos com o açúcar por 5 minutos.' })
      .expect(422);
    const body = response.body as ErrorBody;

    expect(body.error).toBe('NOT_LEGAL');
    expect(body.message).toContain('não parece ser de natureza jurídica');
  });

  it('devolve 503 sem expor detalhes técnicos quando a IA cai', async () => {
    engine.answer = new AIEngineUnavailableError('gemini HTTP 429 interno');

    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .send({ text: 'O prazo para contestação é de 15 dias úteis.' })
      .expect(503);

    const body = response.body as ErrorBody;

    expect(body.message).toBe(AI_UNAVAILABLE_MESSAGE);
    expect(JSON.stringify(response.body)).not.toContain('429');
  });
});
