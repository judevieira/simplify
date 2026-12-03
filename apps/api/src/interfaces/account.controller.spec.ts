import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DeleteAccountUseCase } from '../application/delete-account.use-case';
import { TokenService } from '../domain/auth/token-service';
import { PasswordHasher } from '../domain/user/password-hasher';
import { UserRepository } from '../domain/user/user.repository';
import {
  FakePasswordHasher,
  FakeTokenService,
  InMemoryUsers,
} from '../testing/fakes';
import { AccountController } from './account.controller';

interface ErrorBody {
  error: string;
  message: string;
}

describe('DELETE /conta', () => {
  const AUTH = 'Bearer token-maria';
  let app: INestApplication<App>;
  let users: InMemoryUsers;

  beforeEach(async () => {
    users = new InMemoryUsers();
    users.add('maria', 'senha1234');

    const moduleRef = await Test.createTestingModule({
      controllers: [AccountController],
      providers: [
        DeleteAccountUseCase,
        { provide: UserRepository, useValue: users },
        { provide: PasswordHasher, useValue: new FakePasswordHasher() },
        { provide: TokenService, useValue: new FakeTokenService() },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('sem token: 401', async () => {
    await request(app.getHttpServer())
      .delete('/conta')
      .send({ password: 'senha1234' })
      .expect(401);
  });

  it('sem senha: 400 e nada é apagado', async () => {
    await request(app.getHttpServer())
      .delete('/conta')
      .set('Authorization', AUTH)
      .send({})
      .expect(400);
    expect(users.items).toHaveLength(1);
  });

  it('senha errada: 403 INCORRECT_PASSWORD e nada é apagado', async () => {
    const response = await request(app.getHttpServer())
      .delete('/conta')
      .set('Authorization', AUTH)
      .send({ password: 'chute123' })
      .expect(403);

    expect((response.body as ErrorBody).error).toBe('INCORRECT_PASSWORD');
    expect(users.items).toHaveLength(1);
  });

  it('senha certa: 204, e o mesmo token deixa de funcionar', async () => {
    await request(app.getHttpServer())
      .delete('/conta')
      .set('Authorization', AUTH)
      .send({ password: 'senha1234' })
      .expect(204);

    expect(users.items).toHaveLength(0);
    await request(app.getHttpServer())
      .delete('/conta')
      .set('Authorization', AUTH)
      .send({ password: 'senha1234' })
      .expect(401);
  });
});
