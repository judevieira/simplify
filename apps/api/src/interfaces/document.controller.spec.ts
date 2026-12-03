import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  DocumentView,
  GetDocumentUseCase,
} from '../application/document/get-document.use-case';
import { ListDocumentsUseCase } from '../application/document/list-documents.use-case';
import { RateDocumentUseCase } from '../application/document/rate-document.use-case';
import { SaveDocumentUseCase } from '../application/document/save-document.use-case';
import { FeedbackRepository } from '../domain/document/feedback.repository';
import { UserRepository } from '../domain/user/user.repository';
import { TokenService } from '../domain/auth/token-service';
import { ConversationRepository } from '../domain/conversation/conversation.repository';
import { SavedDocumentSummary } from '../domain/document/saved-document';
import { SavedDocumentRepository } from '../domain/document/saved-document.repository';
import { DataEncryptor } from '../domain/security/data-encryptor';
import {
  FakeEncryptor,
  FakeTokenService,
  InMemoryConversations,
  InMemoryDocuments,
  InMemoryFeedbacks,
  InMemoryUsers,
  outcomeWith,
} from '../testing/fakes';
import { DocumentController } from './document.controller';

interface ErrorBody {
  error: string;
}

describe('rotas do histórico', () => {
  const AUTH = 'Bearer token-maria';
  let app: INestApplication<App>;
  let save: SaveDocumentUseCase;

  beforeEach(async () => {
    const conversations = new InMemoryConversations();
    const documents = new InMemoryDocuments(conversations);
    const encryptor = new FakeEncryptor();
    save = new SaveDocumentUseCase(conversations, documents, encryptor);

    const moduleRef = await Test.createTestingModule({
      controllers: [DocumentController],
      providers: [
        ListDocumentsUseCase,
        GetDocumentUseCase,
        RateDocumentUseCase,
        { provide: ConversationRepository, useValue: conversations },
        { provide: SavedDocumentRepository, useValue: documents },
        { provide: FeedbackRepository, useValue: new InMemoryFeedbacks() },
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
  });

  afterEach(async () => {
    await app.close();
  });

  function saveFor(userId: string) {
    return save.execute({
      userId,
      inputType: 'PDF',
      outcome: outcomeWith('Cobrança'),
    });
  }

  it('sem token, as duas rotas respondem 401', async () => {
    const ref = await saveFor('maria');

    await request(app.getHttpServer())
      .get(`/conversas/${ref.conversationId}/documentos`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/documentos/${ref.documentId}`)
      .expect(401);
  });

  it('lista os documentos da própria pasta', async () => {
    const ref = await saveFor('maria');

    const response = await request(app.getHttpServer())
      .get(`/conversas/${ref.conversationId}/documentos`)
      .set('Authorization', AUTH)
      .expect(200);
    const list = response.body as SavedDocumentSummary[];

    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: ref.documentId, title: 'Cobrança' });
  });

  it('abre o próprio documento com o CPF restaurado', async () => {
    const ref = await saveFor('maria');

    const response = await request(app.getHttpServer())
      .get(`/documentos/${ref.documentId}`)
      .set('Authorization', AUTH)
      .expect(200);
    const view = response.body as DocumentView;

    expect(view.result.citizenTranslation).toContain('538.294.176-03');
    expect(view.sourceText).toContain('538.294.176-03');
  });

  it('documento de outra pessoa: 404 DOCUMENT_NOT_FOUND', async () => {
    const ref = await saveFor('joao');

    const response = await request(app.getHttpServer())
      .get(`/documentos/${ref.documentId}`)
      .set('Authorization', AUTH)
      .expect(404);

    expect((response.body as ErrorBody).error).toBe('DOCUMENT_NOT_FOUND');
  });

  it('pasta de outra pessoa: 404 CONVERSATION_NOT_FOUND', async () => {
    const ref = await saveFor('joao');

    const response = await request(app.getHttpServer())
      .get(`/conversas/${ref.conversationId}/documentos`)
      .set('Authorization', AUTH)
      .expect(404);

    expect((response.body as ErrorBody).error).toBe('CONVERSATION_NOT_FOUND');
  });

  it('feedback: guarda a avaliação e ela aparece ao abrir o documento', async () => {
    const ref = await saveFor('maria');

    await request(app.getHttpServer())
      .put(`/documentos/${ref.documentId}/feedback`)
      .set('Authorization', AUTH)
      .send({ isPositive: true })
      .expect(200, { documentId: ref.documentId, isPositive: true });
    const response = await request(app.getHttpServer())
      .get(`/documentos/${ref.documentId}`)
      .set('Authorization', AUTH)
      .expect(200);

    expect((response.body as DocumentView).feedback).toBe(true);
  });

  it('feedback sem isPositive booleano: 400', async () => {
    const ref = await saveFor('maria');

    await request(app.getHttpServer())
      .put(`/documentos/${ref.documentId}/feedback`)
      .set('Authorization', AUTH)
      .send({ isPositive: 'sim' })
      .expect(400);
  });

  it('feedback em documento de outra pessoa: 404', async () => {
    const ref = await saveFor('joao');

    await request(app.getHttpServer())
      .put(`/documentos/${ref.documentId}/feedback`)
      .set('Authorization', AUTH)
      .send({ isPositive: false })
      .expect(404);
  });
});
