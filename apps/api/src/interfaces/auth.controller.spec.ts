import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { LoginUseCase } from '../application/login.use-case';
import { RegisterUserUseCase } from '../application/register-user.use-case';
import { TokenService } from '../domain/auth/token-service';
import { PasswordHasher } from '../domain/user/password-hasher';
import { NewUser, User } from '../domain/user/user';
import { UserRepository } from '../domain/user/user.repository';
import { AuthController } from './auth.controller';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
}

class InMemoryUserRepository extends UserRepository {
  readonly users: User[] = [];

  findByEmail(email: string): Promise<User | null> {
    return Promise.resolve(this.users.find((u) => u.email === email) ?? null);
  }

  create(user: NewUser): Promise<User> {
    const created: User = {
      id: `user-${this.users.length + 1}`,
      ...user,
      createdAt: new Date('2026-12-01T12:00:00Z'),
    };
    this.users.push(created);
    return Promise.resolve(created);
  }

  findById(): Promise<User | null> {
    return Promise.reject(new Error('não usado nas rotas de auth'));
  }

  deleteById(): Promise<void> {
    return Promise.reject(new Error('não usado nas rotas de auth'));
  }
}

class FakePasswordHasher extends PasswordHasher {
  hash(password: string): Promise<string> {
    return Promise.resolve(`hash:${password}`);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `hash:${password}`);
  }
}

class FakeTokenService extends TokenService {
  issue(userId: string): Promise<string> {
    return Promise.resolve(`token:${userId}`);
  }

  verify(): Promise<string | null> {
    return Promise.resolve(null);
  }
}

const VALID_BODY = {
  name: 'Maria',
  email: 'maria@email.com',
  password: 'senha123',
  acceptedTerms: true,
};

async function createApp(
  repository: InMemoryUserRepository,
): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    controllers: [AuthController],
    providers: [
      RegisterUserUseCase,
      LoginUseCase,
      { provide: UserRepository, useValue: repository },
      { provide: PasswordHasher, useValue: new FakePasswordHasher() },
      { provide: TokenService, useValue: new FakeTokenService() },
    ],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  await app.init();
  return app;
}

describe('POST /auth/cadastro', () => {
  let app: INestApplication<App>;
  let repository: InMemoryUserRepository;

  beforeEach(async () => {
    repository = new InMemoryUserRepository();
    app = await createApp(repository);
  });

  afterEach(async () => {
    await app.close();
  });

  it('cria a conta e responde 201 sem o passwordHash', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/cadastro')
      .send(VALID_BODY)
      .expect(201);

    expect(response.body).toEqual({
      id: 'user-1',
      name: 'Maria',
      email: 'maria@email.com',
      createdAt: '2026-12-01T12:00:00.000Z',
    });
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(repository.users).toHaveLength(1);
  });

  it('responde 400 quando falta um campo', async () => {
    await request(app.getHttpServer())
      .post('/auth/cadastro')
      .send({ name: 'Maria', email: 'maria@email.com' })
      .expect(400);

    expect(repository.users).toHaveLength(0);
  });

  it('responde 400 quando falta o acceptedTerms', async () => {
    await request(app.getHttpServer())
      .post('/auth/cadastro')
      .send({ name: 'Maria', email: 'maria@email.com', password: 'senha123' })
      .expect(400);

    expect(repository.users).toHaveLength(0);
  });

  it('responde 400 INVALID_REGISTRATION quando os termos não foram aceitos', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/cadastro')
      .send({ ...VALID_BODY, acceptedTerms: false })
      .expect(400);

    const body = response.body as ErrorBody;
    expect(body.error).toBe('INVALID_REGISTRATION');
    expect(body.message).toBe(
      'Você precisa aceitar os Termos de Uso para criar a conta.',
    );
    expect(repository.users).toHaveLength(0);
  });

  it('responde 400 INVALID_REGISTRATION com senha fraca', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/cadastro')
      .send({ ...VALID_BODY, password: 'fraca' })
      .expect(400);

    const body = response.body as ErrorBody;
    expect(body.error).toBe('INVALID_REGISTRATION');
    expect(body.message).toBe(
      'A senha deve ter pelo menos 8 caracteres, com letras e números.',
    );
  });

  it('responde 409 EMAIL_IN_USE com e-mail repetido', async () => {
    await request(app.getHttpServer())
      .post('/auth/cadastro')
      .send(VALID_BODY)
      .expect(201);

    const response = await request(app.getHttpServer())
      .post('/auth/cadastro')
      .send({ ...VALID_BODY, email: 'MARIA@email.com' })
      .expect(409);

    const body = response.body as ErrorBody;
    expect(body.error).toBe('EMAIL_IN_USE');
    expect(body.message).toBe('Este e-mail já está em uso. Tente fazer login.');
    expect(repository.users).toHaveLength(1);
  });
});

describe('POST /auth/login', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const repository = new InMemoryUserRepository();
    await repository.create({
      name: 'Maria',
      email: 'maria@email.com',
      passwordHash: 'hash:senha123',
      termsAcceptedAt: new Date('2026-12-01T12:00:00Z'),
    });
    app = await createApp(repository);
  });

  afterEach(async () => {
    await app.close();
  });

  it('responde 200 com o token e os dados públicos', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'maria@email.com', password: 'senha123' })
      .expect(200);

    expect(response.body).toEqual({
      accessToken: 'token:user-1',
      user: { id: 'user-1', name: 'Maria', email: 'maria@email.com' },
    });
  });

  it('responde 401 INVALID_CREDENTIALS com senha errada', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'maria@email.com', password: 'errada123' })
      .expect(401);

    const body = response.body as ErrorBody;
    expect(body.error).toBe('INVALID_CREDENTIALS');
    expect(body.message).toBe('E-mail ou senha incorretos.');
  });

  it('responde 400 quando falta um campo', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'maria@email.com' })
      .expect(400);
  });
});
