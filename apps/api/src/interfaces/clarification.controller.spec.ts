import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AskClarificationUseCase } from '../application/clarification/ask-clarification.use-case';
import { ClarificationContextBuilder } from '../application/clarification/clarification-context.builder';
import { ClarificationView } from '../application/clarification/clarification-view';
import { ListClarificationsUseCase } from '../application/clarification/list-clarifications.use-case';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { AIEngineUnavailableError } from '../domain/ai/ai-engine-unavailable.error';
import { TokenService } from '../domain/auth/token-service';
import { ClarificationQueryRepository } from '../domain/clarification/clarification-query.repository';
import { ConversationRepository } from '../domain/conversation/conversation.repository';
import { SavedDocumentRepository } from '../domain/document/saved-document.repository';
import { DataEncryptor } from '../domain/security/data-encryptor';
import { UserRepository } from '../domain/user/user.repository';
import {
  documentWith,
  FakeClarifyingAI,
  FakeEncryptor,
  FakeTokenService,
  InMemoryClarificationQueries,
  InMemoryConversations,
  InMemoryDocuments,
  InMemoryUsers,
} from '../testing/fakes';
import { ClarificationController } from './clarification.controller';

interface ErrorBody {
  error: string;
}

describe('rotas de perguntas', () => {
  const AUTH = 'Bearer token-maria';
  let app: INestApplication<App>;
  let conversations: InMemoryConversations;
  let documents: InMemoryDocuments;
  let encryptor: FakeEncryptor;
  let ai: FakeClarifyingAI;
  let conversationId: string;

  beforeEach(async () => {
    conversations = new InMemoryConversations();
    documents = new InMemoryDocuments(conversations);
    encryptor = new FakeEncryptor();
    ai = new FakeClarifyingAI();

    const moduleRef = await Test.createTestingModule({
      controllers: [ClarificationController],
      providers: [
        AskClarificationUseCase,
        ListClarificationsUseCase,
        ClarificationContextBuilder,
        { provide: ConversationRepository, useValue: conversations },
        { provide: SavedDocumentRepository, useValue: documents },
        {
          provide: ClarificationQueryRepository,
          useValue: new InMemoryClarificationQueries(),
        },
        { provide: AIEngineStrategy, useValue: ai },
        { provide: DataEncryptor, useValue: encryptor },
        { provide: TokenService, useValue: new FakeTokenService() },
        {
          provide: UserRepository,
          useValue: new InMemoryUsers('maria', 'joao'),
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    conversationId = (await conversations.create('maria', 'Aluguel')).id;
  });

  afterEach(async () => {
    await app.close();
  });

  function addDocument(): Promise<unknown> {
    return documents.create(
      documentWith(conversationId, 'Contrato', 'Texto.', {}, encryptor),
    );
  }

  function postQuestion(body: object, auth = AUTH) {
    return request(app.getHttpServer())
      .post(`/conversas/${conversationId}/perguntas`)
      .set('Authorization', auth)
      .send(body);
  }

  it('sem token: 401 nas duas rotas', async () => {
    await request(app.getHttpServer())
      .post(`/conversas/${conversationId}/perguntas`)
      .send({ question: 'o que é?' })
      .expect(401);
    await request(app.getHttpServer())
      .get(`/conversas/${conversationId}/perguntas`)
      .expect(401);
  });

  it('pergunta e depois vê a troca no chat da pasta', async () => {
    await addDocument();

    const created = await postQuestion({ question: 'o que é fiador?' }).expect(
      201,
    );
    const chat = await request(app.getHttpServer())
      .get(`/conversas/${conversationId}/perguntas`)
      .set('Authorization', AUTH)
      .expect(200);

    expect((created.body as ClarificationView).answer).toBe('Resposta da IA.');
    expect((chat.body as ClarificationView[]).map((c) => c.question)).toEqual([
      'o que é fiador?',
    ]);
  });

  it('sem o campo question em texto: 400', async () => {
    await postQuestion({ question: 42 }).expect(400);
  });

  it('pergunta vazia: 400 INVALID_QUESTION', async () => {
    const response = await postQuestion({ question: '  ' }).expect(400);

    expect((response.body as ErrorBody).error).toBe('INVALID_QUESTION');
  });

  it('pasta de outra pessoa: 404 CONVERSATION_NOT_FOUND', async () => {
    await addDocument();

    const response = await postQuestion(
      { question: 'o que é?' },
      'Bearer token-joao',
    ).expect(404);

    expect((response.body as ErrorBody).error).toBe('CONVERSATION_NOT_FOUND');
  });

  it('pasta sem documento: 422 EMPTY_CONVERSATION', async () => {
    const response = await postQuestion({ question: 'o que é?' }).expect(422);

    expect((response.body as ErrorBody).error).toBe('EMPTY_CONVERSATION');
  });

  it('IA indisponível: 503 AI_UNAVAILABLE', async () => {
    await addDocument();
    ai.answer = new AIEngineUnavailableError('fora do ar');

    const response = await postQuestion({ question: 'o que é?' }).expect(503);

    expect((response.body as ErrorBody).error).toBe('AI_UNAVAILABLE');
  });
});
