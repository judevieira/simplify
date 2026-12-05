import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  AI_DISCLAIMER,
  SavedSimplificationResponse,
  SimplificationResponse,
  SimplificationResult,
  ClarificationResult,
} from '@simplify/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { SaveDocumentUseCase } from '../application/document/save-document.use-case';
import { SimplifyAndSaveUseCase } from '../application/document/simplify-and-save.use-case';
import { SimplifyDocumentUseCase } from '../application/simplify-document.use-case';
import { SimplifyTextUseCase } from '../application/simplify-text.use-case';
import { AIEngineUnavailableError } from '../domain/ai/ai-engine-unavailable.error';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { EngineSimplification } from '../domain/ai/engine-simplification';
import { TokenService } from '../domain/auth/token-service';
import { TranslationCacheRepository } from '../domain/cache/translation-cache.repository';
import { ConversationRepository } from '../domain/conversation/conversation.repository';
import { DocumentTextExtractor } from '../domain/document/document-text-extractor';
import { FileSizeLimit } from '../domain/document/file-size-limit';
import { SavedDocumentRepository } from '../domain/document/saved-document.repository';
import { TextExtractionError } from '../domain/document/text-extraction.error';
import { TooManyScannedPagesError } from '../domain/document/too-many-scanned-pages.error';
import { DataEncryptor } from '../domain/security/data-encryptor';
import {
  FakeEncryptor,
  FakeIpHasher,
  FakeTokenService,
  InMemoryAnonymousUsage,
  InMemoryConversations,
  InMemoryDocuments,
  InMemoryUsers,
} from '../testing/fakes';
import { ConsumeAnonymousQuotaUseCase } from '../application/consume-anonymous-quota.use-case';
import { AnonymousUsageRepository } from '../domain/quota/anonymous-usage.repository';
import { IpHasher } from '../domain/quota/ip-hasher';
import { UserRepository } from '../domain/user/user.repository';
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
  calls = 0;

  simplify(): Promise<EngineSimplification> {
    this.calls++;
    return this.answer instanceof Error
      ? Promise.reject(this.answer)
      : Promise.resolve({ result: this.answer, fromFallback: false });
  }

  clarify(): Promise<ClarificationResult> {
    throw new Error('não usado');
  }
}

class EmptyCache extends TranslationCacheRepository {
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

class FakeDocumentTextExtractor extends DocumentTextExtractor {
  answer: string | Error = 'O prazo para contestação é de 15 dias úteis.';
  calls = 0;

  extract(): Promise<string> {
    this.calls++;
    return this.answer instanceof Error
      ? Promise.reject(this.answer)
      : Promise.resolve(this.answer);
  }
}

async function createApp(
  engine: FakeAIEngine,
  extractor: FakeDocumentTextExtractor,
) {
  const conversations = new InMemoryConversations();
  const documents = new InMemoryDocuments(conversations);
  const moduleRef = await Test.createTestingModule({
    controllers: [SimplificationController],
    providers: [
      SimplifyTextUseCase,
      SimplifyDocumentUseCase,
      SimplifyAndSaveUseCase,
      SaveDocumentUseCase,
      { provide: AIEngineStrategy, useValue: engine },
      { provide: TranslationCacheRepository, useValue: new EmptyCache() },
      { provide: DocumentTextExtractor, useValue: extractor },
      { provide: ConversationRepository, useValue: conversations },
      { provide: SavedDocumentRepository, useValue: documents },
      { provide: DataEncryptor, useValue: new FakeEncryptor() },
      { provide: TokenService, useValue: new FakeTokenService() },
      { provide: UserRepository, useValue: new InMemoryUsers('maria') },
      ConsumeAnonymousQuotaUseCase,
      {
        provide: AnonymousUsageRepository,
        useValue: new InMemoryAnonymousUsage(),
      },
      { provide: IpHasher, useValue: new FakeIpHasher() },
    ],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  await app.init();
  return { app, conversations, documents };
}

describe('POST /simplificacoes', () => {
  let app: INestApplication<App>;
  let engine: FakeAIEngine;
  let extractor: FakeDocumentTextExtractor;

  beforeEach(async () => {
    engine = new FakeAIEngine();
    extractor = new FakeDocumentTextExtractor();
    ({ app } = await createApp(engine, extractor));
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
    ({ app } = await createApp(new FakeAIEngine(), extractor));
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

describe('simplificação com login', () => {
  const TEXT = 'O prazo para contestação é de 15 dias úteis.';
  const AUTH = 'Bearer token-maria';
  let app: INestApplication<App>;
  let engine: FakeAIEngine;
  let extractor: FakeDocumentTextExtractor;
  let conversations: InMemoryConversations;
  let documents: InMemoryDocuments;

  beforeEach(async () => {
    engine = new FakeAIEngine();
    extractor = new FakeDocumentTextExtractor();
    ({ app, conversations, documents } = await createApp(engine, extractor));
  });

  afterEach(async () => {
    await app.close();
  });

  it('sem token, simplifica e não salva nada', async () => {
    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .send({ text: TEXT })
      .expect(200);

    expect(response.body).not.toHaveProperty('documentId');
    expect(documents.items).toHaveLength(0);
  });

  it('com token, salva numa conversa nova e devolve os ids', async () => {
    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .set('Authorization', AUTH)
      .send({ text: TEXT })
      .expect(200);
    const body = response.body as SavedSimplificationResponse;

    expect(body.result.citizenTranslation).toBe(
      LEGAL_ANSWER.citizenTranslation,
    );
    expect(conversations.items[0].userId).toBe('maria');
    expect(body.conversationId).toBe(conversations.items[0].id);
    expect(body.documentId).toBe(documents.items[0].id);
  });

  it('com conversationId da pessoa, salva dentro dela', async () => {
    const open = await conversations.create('maria', 'Aluguel');

    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .set('Authorization', AUTH)
      .send({ text: TEXT, conversationId: open.id })
      .expect(200);

    expect((response.body as SavedSimplificationResponse).conversationId).toBe(
      open.id,
    );
    expect(conversations.items).toHaveLength(1);
  });

  it('conversa de outra pessoa: 404 sem chamar a IA', async () => {
    const fromJoao = await conversations.create('joao', 'Do João');

    const response = await request(app.getHttpServer())
      .post('/simplificacoes')
      .set('Authorization', AUTH)
      .send({ text: TEXT, conversationId: fromJoao.id })
      .expect(404);

    expect((response.body as ErrorBody).error).toBe('CONVERSATION_NOT_FOUND');
    expect(engine.calls).toBe(0);
    expect(documents.items).toHaveLength(0);
  });

  it('token inválido: 401 sem chamar a IA', async () => {
    await request(app.getHttpServer())
      .post('/simplificacoes')
      .set('Authorization', 'Bearer falso')
      .send({ text: TEXT })
      .expect(401);

    expect(engine.calls).toBe(0);
  });

  it('conversationId sem token: 401', async () => {
    await request(app.getHttpServer())
      .post('/simplificacoes')
      .send({ text: TEXT, conversationId: 'conv-1' })
      .expect(401);
  });

  it('conversationId que não é texto: 400', async () => {
    await request(app.getHttpServer())
      .post('/simplificacoes')
      .set('Authorization', AUTH)
      .send({ text: TEXT, conversationId: 42 })
      .expect(400);
  });

  it('arquivo com token: salva com o tipo do arquivo', async () => {
    await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .set('Authorization', AUTH)
      .attach('file', Buffer.from('bytes'), 'contrato.docx')
      .expect(200);

    expect(documents.items[0].inputType).toBe('DOCX');
  });

  it('anônimo: a 3ª simplificação do dia é bloqueada com 429, sem chamar a IA', async () => {
    for (let i = 0; i < 2; i++) {
      await request(app.getHttpServer())
        .post('/simplificacoes')
        .send({ text: TEXT })
        .expect(200);
    }

    const response = await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .attach('file', Buffer.from('bytes'), 'contrato.pdf')
      .expect(429);

    expect((response.body as ErrorBody).error).toBe('DAILY_LIMIT_REACHED');
    expect((response.body as ErrorBody).message).toContain('Crie uma conta');
    expect(engine.calls).toBe(2);
  });

  it('logado: não entra na cota anônima', async () => {
    for (let i = 0; i < 3; i++) {
      await request(app.getHttpServer())
        .post('/simplificacoes')
        .set('Authorization', AUTH)
        .send({ text: TEXT })
        .expect(200);
    }
  });

  it('arquivo com conversa de outra pessoa: 404 sem extrair o texto', async () => {
    const fromJoao = await conversations.create('joao', 'Do João');

    await request(app.getHttpServer())
      .post('/simplificacoes/arquivo')
      .set('Authorization', AUTH)
      .field('conversationId', fromJoao.id)
      .attach('file', Buffer.from('bytes'), 'contrato.pdf')
      .expect(404);

    expect(extractor.calls).toBe(0);
  });
});
