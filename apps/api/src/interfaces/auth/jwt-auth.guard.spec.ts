import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { TokenService } from '../../domain/auth/token-service';
import { UserRepository } from '../../domain/user/user.repository';
import { InMemoryUsers } from '../../testing/fakes';
import { CurrentUserId } from './current-user-id.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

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

@Controller('protegida')
@UseGuards(JwtAuthGuard)
class ProtectedTestController {
  @Get()
  whoAmI(@CurrentUserId() userId: string): { userId: string } {
    return { userId };
  }
}

describe('JwtAuthGuard', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProtectedTestController],
      providers: [
        JwtAuthGuard,
        { provide: TokenService, useValue: new FakeTokenService() },
        { provide: UserRepository, useValue: new InMemoryUsers('user-1') },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('responde 401 sem o cabeçalho Authorization', async () => {
    const response = await request(app.getHttpServer())
      .get('/protegida')
      .expect(401);

    expect((response.body as { message: string }).message).toBe(
      'Faça login para continuar.',
    );
  });

  it('responde 401 quando o esquema não é Bearer', async () => {
    await request(app.getHttpServer())
      .get('/protegida')
      .set('Authorization', 'Basic token-user-1')
      .expect(401);
  });

  it('responde 401 com token inválido', async () => {
    await request(app.getHttpServer())
      .get('/protegida')
      .set('Authorization', 'Bearer inventado')
      .expect(401);
  });

  it('com token válido, o controller recebe o id do usuário', async () => {
    const response = await request(app.getHttpServer())
      .get('/protegida')
      .set('Authorization', 'Bearer token-user-1')
      .expect(200);

    expect(response.body).toEqual({ userId: 'user-1' });
  });

  it('responde 401 com token válido de uma conta que já foi excluída', async () => {
    await request(app.getHttpServer())
      .get('/protegida')
      .set('Authorization', 'Bearer token-conta-excluida')
      .expect(401);
  });
});
