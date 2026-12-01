import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  AI_DISCLAIMER,
  SimplificationResponse,
  SimplificationResult,
} from '@simplify/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { SimplifyDocumentUseCase } from '../application/simplify-document.use-case';
import { SimplifyTextUseCase } from '../application/simplify-text.use-case';
import { AIEngineUnavailableError } from '../domain/ai/ai-engine-unavailable.error';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { TranslationCacheRepository } from '../domain/cache/translation-cache.repository';
import { DocumentTextExtractor } from '../domain/document/document-text-extractor';
import { FileSizeLimit } from '../domain/document/file-size-limit';
import { TextExtractionError } from '../domain/document/text-extraction.error';
import { TooManyScannedPagesError } from '../domain/document/too-many-scanned-pages.error';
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

class FakeDocumentTextExtractor extends DocumentTextExtractor {
  answer: string | Error = 'O prazo para contestação é de 15 dias úteis.';

  extract(): Promise<string> {
    return this.answer instanceof Error
      ? Promise.reject(this.answer)
      : Promise.resolve(this.answer);
  }
}

describe('POST /simplificacoes', () => {
  let app: INestApplication<App>;
  let engine: FakeAIEngine;
  let extractor: FakeDocumentTextExtractor;

  beforeEach(async () => {
    engine = new FakeAIEngine();
    extractor = new FakeDocumentTextExtractor();
    const moduleRef = await Test.createTestingModule({
      controllers: [SimplificationController],
      providers: [
        SimplifyTextUseCase,
        SimplifyDocumentUseCase,
        { provide: AIEngineStrategy, useValue: engine },
        { provide: TranslationCacheRepository, useValue: new EmptyCache() },
        { provide: DocumentTextExtractor, useValue: extractor },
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

describe('POST /simplificacoes/arquivo', () => {
  let app: INestApplication<App>;
  let extractor: FakeDocumentTextExtractor;
  const fileContent = Buffer.from('bytes do arquivo');

  beforeEach(async () => {
    extractor = new FakeDocumentTextExtractor();
    const moduleRef = await Test.createTestingModule({
      controllers: [SimplificationController],
      providers: [
        SimplifyTextUseCase,
        SimplifyDocumentUseCase,
        { provide: AIEngineStrategy, useValue: new FakeAIEngine() },
        { provide: TranslationCacheRepository, useValue: new EmptyCache() },
        { provide: DocumentTextExtractor, useValue: extractor },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('devolve 200 com a simplificação do texto extraído', async () => {
    const response = await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .attach('file', fileContent, 'contrato.docx')
      .expect(200);
    const body = response.body as SimplificationResponse;

    expect(body.result.citizenTranslation).toBe(
      LEGAL_ANSWER.citizenTranslation,
    );
    expect(body.aiDisclaimer).toBe(AI_DISCLAIMER);
  });

  it('devolve 400 quando nenhum arquivo é enviado', async () => {
    await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .expect(400);
  });

  it('devolve 415 para formato não suportado', async () => {
    const response = await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .attach('file', fileContent, 'planilha.xlsx')
      .expect(415);
    const body = response.body as ErrorBody;

    expect(body.error).toBe('UNSUPPORTED_FORMAT');
    expect(body.message).toContain('Formato de arquivo não suportado');
  });

  it('devolve 413 com mensagem em português para arquivo acima de 5MB', async () => {
    const bigFile = Buffer.alloc(FileSizeLimit.MAX_BYTES + 1);

    const response = await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .attach('file', bigFile, 'contrato.pdf')
      .expect(413);
    const body = response.body as ErrorBody;

    expect(body.error).toBe('FILE_TOO_LARGE');
    expect(body.message).toContain('5MB');
  });

  it('devolve 422 quando não é possível extrair texto do arquivo', async () => {
    extractor.answer = new TextExtractionError();

    const response = await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .attach('file', fileContent, 'escaneado.pdf')
      .expect(422);
    const body = response.body as ErrorBody;

    expect(body.error).toBe('UNREADABLE_FILE');
    expect(body.message).toContain('Não conseguimos extrair texto legível');
  });

  it('devolve 422 quando o PDF tem páginas escaneadas demais', async () => {
    extractor.answer = new TooManyScannedPagesError(20);

    const response = await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .attach('file', fileContent, 'processo.pdf')
      .expect(422);
    const body = response.body as ErrorBody;

    expect(body.error).toBe('TOO_MANY_PAGES');
    expect(body.message).toContain('mais de 20 páginas escaneadas');
  });
});
