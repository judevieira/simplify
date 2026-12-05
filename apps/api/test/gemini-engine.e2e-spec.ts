import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { GeminiEngine } from '../src/infrastructure/ai/gemini.engine';

describe('GeminiEngine (integração com a API real do Gemini)', () => {
  let engine: GeminiEngine;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot()],
      providers: [GeminiEngine],
    }).compile();

    engine = moduleRef.get(GeminiEngine);
  });

  it('simplifica um trecho jurídico curto', async () => {
    const { result } = await engine.simplify(
      'O LOCATÁRIO obriga-se a pagar o aluguel até o dia 5 de cada mês, sob pena de multa de 10% (dez por cento).',
    );

    expect(result.isJuridico).toBe(true);
    expect(result.citizenTranslation.length).toBeGreaterThan(0);
    expect(result.actionsAndDeadlines.length).toBeGreaterThan(0);
  }, 120000);
});
