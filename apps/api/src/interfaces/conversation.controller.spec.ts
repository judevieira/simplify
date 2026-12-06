import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ConversationView } from '../application/conversation/conversation-view';
import { CreateConversationUseCase } from '../application/conversation/create-conversation.use-case';
import { DeleteConversationUseCase } from '../application/conversation/delete-conversation.use-case';
import { ListConversationsUseCase } from '../application/conversation/list-conversations.use-case';
import { RenameConversationUseCase } from '../application/conversation/rename-conversation.use-case';
import { TokenService } from '../domain/auth/token-service';
import { Conversation } from '../domain/conversation/conversation';
import { ConversationRepository } from '../domain/conversation/conversation.repository';
import { UserRepository } from '../domain/user/user.repository';
import { InMemoryUsers } from '../testing/fakes';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { ConversationController } from './conversation.controller';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
}

const CREATED_AT = new Date('2026-12-01T12:00:00Z');
const MARIA = 'Bearer token-maria';
const JOAO = 'Bearer token-joao';

class InMemoryConversationRepository extends ConversationRepository {
  readonly conversations: Conversation[] = [];

  create(userId: string, title: string): Promise<Conversation> {
    const conversation: Conversation = {
      id: `conv-${this.conversations.length + 1}`,
      userId,
      title,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    };
    this.conversations.push(conversation);
    return Promise.resolve(conversation);
  }

  listByUser(userId: string): Promise<Conversation[]> {
    return Promise.resolve(
      this.conversations.filter((c) => c.userId === userId),
    );
  }

  findByIdForUser(id: string, userId: string): Promise<Conversation | null> {
    return Promise.resolve(
      this.conversations.find((c) => c.id === id && c.userId === userId) ??
        null,
    );
  }

  rename(id: string, title: string): Promise<Conversation> {
    const conversation = this.conversations.find((c) => c.id === id)!;
    conversation.title = title;
    return Promise.resolve(conversation);
  }

  deleteForUser(id: string, userId: string): Promise<boolean> {
    const index = this.conversations.findIndex(
      (c) => c.id === id && c.userId === userId,
    );
    if (index === -1) {
      return Promise.resolve(false);
    }
    this.conversations.splice(index, 1);
    return Promise.resolve(true);
  }
}

class FakeTokenService extends TokenService {
  issue(userId: string): Promise<string> {
    return Promise.resolve(`token-${userId}`);
  }

  verify(token: string): Promise<string | null> {
    return Promise.resolve(
      token.startsWith('token-') ? token.slice('token-'.length) : null,
    );
  }
}

describe('/conversas', () => {
  let app: INestApplication<App>;
  let repository: InMemoryConversationRepository;
  let joaoConversation: Conversation;

  beforeEach(async () => {
    repository = new InMemoryConversationRepository();
    joaoConversation = await repository.create('joao', 'Processo do João');

    const moduleRef = await Test.createTestingModule({
      controllers: [ConversationController],
      providers: [
        CreateConversationUseCase,
        ListConversationsUseCase,
        RenameConversationUseCase,
        DeleteConversationUseCase,
        JwtAuthGuard,
        { provide: ConversationRepository, useValue: repository },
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

  describe('sem token', () => {
    it('responde 401 ao criar', async () => {
      await request(app.getHttpServer())
        .post('/conversas')
        .send({ title: 'Aluguel' })
        .expect(401);
    });

    it('responde 401 ao listar', async () => {
      await request(app.getHttpServer()).get('/conversas').expect(401);
    });

    it('responde 401 ao renomear', async () => {
      await request(app.getHttpServer())
        .patch(`/conversas/${joaoConversation.id}`)
        .send({ title: 'Peguei' })
        .expect(401);
    });
  });

  describe('POST /conversas', () => {
    it('cria a conversa para o dono do token e responde 201', async () => {
      const response = await request(app.getHttpServer())
        .post('/conversas')
        .set('Authorization', MARIA)
        .send({ title: '  Aluguel ' })
        .expect(201);

      expect(response.body).toEqual({
        id: 'conv-2',
        title: 'Aluguel',
        createdAt: CREATED_AT.toISOString(),
        updatedAt: CREATED_AT.toISOString(),
      });
      expect(repository.conversations.at(-1)?.userId).toBe('maria');
    });

    it('responde 400 sem o campo title', async () => {
      await request(app.getHttpServer())
        .post('/conversas')
        .set('Authorization', MARIA)
        .send({})
        .expect(400);
    });

    it('responde 400 INVALID_TITLE com título vazio', async () => {
      const response = await request(app.getHttpServer())
        .post('/conversas')
        .set('Authorization', MARIA)
        .send({ title: '   ' })
        .expect(400);

      expect((response.body as ErrorBody).error).toBe('INVALID_TITLE');
    });
  });

  describe('GET /conversas', () => {
    it('lista só as conversas do dono do token', async () => {
      await request(app.getHttpServer())
        .post('/conversas')
        .set('Authorization', MARIA)
        .send({ title: 'Aluguel' })
        .expect(201);

      const response = await request(app.getHttpServer())
        .get('/conversas')
        .set('Authorization', MARIA)
        .expect(200);

      const titles = (response.body as ConversationView[]).map((c) => c.title);
      expect(titles).toEqual(['Aluguel']);
    });
  });

  describe('PATCH /conversas/:id', () => {
    it('renomeia a própria conversa', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/conversas/${joaoConversation.id}`)
        .set('Authorization', JOAO)
        .send({ title: 'Processo trabalhista' })
        .expect(200);

      expect((response.body as ConversationView).title).toBe(
        'Processo trabalhista',
      );
    });

    it('responde 404 ao tentar renomear a conversa de outro usuário', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/conversas/${joaoConversation.id}`)
        .set('Authorization', MARIA)
        .send({ title: 'Peguei' })
        .expect(404);

      const body = response.body as ErrorBody;
      expect(body.error).toBe('CONVERSATION_NOT_FOUND');
      expect(body.message).toBe('Conversa não encontrada.');
      expect(joaoConversation.title).toBe('Processo do João');
    });
  });

  describe('DELETE /conversas/:id', () => {
    it('responde 401 sem token', async () => {
      await request(app.getHttpServer())
        .delete(`/conversas/${joaoConversation.id}`)
        .expect(401);
      expect(repository.conversations).toHaveLength(1);
    });

    it('apaga a própria conversa e responde 204', async () => {
      await request(app.getHttpServer())
        .delete(`/conversas/${joaoConversation.id}`)
        .set('Authorization', JOAO)
        .expect(204);

      expect(repository.conversations).toHaveLength(0);
    });

    it('responde 404 ao tentar apagar a conversa de outro usuário', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/conversas/${joaoConversation.id}`)
        .set('Authorization', MARIA)
        .expect(404);

      expect((response.body as ErrorBody).error).toBe('CONVERSATION_NOT_FOUND');
      expect(repository.conversations).toHaveLength(1);
    });
  });
});
