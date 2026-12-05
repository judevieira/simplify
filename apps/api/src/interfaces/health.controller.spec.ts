import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DatabaseProbe } from '../domain/health/database-probe';
import { HealthController } from './health.controller';

class FakeProbe extends DatabaseProbe {
  reachable = true;
  isReachable(): Promise<boolean> {
    return Promise.resolve(this.reachable);
  }
}

describe('GET /saude', () => {
  let app: INestApplication<App>;
  let probe: FakeProbe;

  beforeEach(async () => {
    probe = new FakeProbe();
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DatabaseProbe, useValue: probe }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  it('responde 200 quando o banco responde', async () => {
    await request(app.getHttpServer())
      .get('/saude')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('responde 503 quando o banco não responde', async () => {
    probe.reachable = false;
    await request(app.getHttpServer()).get('/saude').expect(503);
  });
});
