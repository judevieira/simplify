import {
  AI_DISCLAIMER,
  ClarificationResult,
  SimplificationResult,
} from '@simplify/shared';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { EngineSimplification } from '../domain/ai/engine-simplification';
import { TranslationCacheRepository } from '../domain/cache/translation-cache.repository';
import { CharacterCounter } from '../domain/metrics/character-counter';
import { ReadabilityIndex } from '../domain/readability/readability-index';
import { NonLegalContentError } from '../domain/validation/non-legal-content.error';
import { UnreadableInputError } from '../domain/validation/unreadable-input.error';
import { SimplifyTextUseCase } from './simplify-text.use-case';

class FakeAIEngine extends AIEngineStrategy {
  receivedText = '';
  calls = 0;
  /** Simula a resposta vindo do modelo reserva. */
  fromFallback = false;

  constructor(private readonly answer: SimplificationResult) {
    super();
  }

  simplify(anonymizedText: string): Promise<EngineSimplification> {
    this.receivedText = anonymizedText;
    this.calls++;
    return Promise.resolve({
      result: this.answer,
      fromFallback: this.fromFallback,
    });
  }

  clarify(): Promise<ClarificationResult> {
    throw new Error('não usado');
  }
}

class FakeCache extends TranslationCacheRepository {
  private readonly entries = new Map<string, SimplificationResult>();
  savedSourceText = '';

  findValidByHash(contentHash: string): Promise<SimplificationResult | null> {
    return Promise.resolve(this.entries.get(contentHash) ?? null);
  }

  save(
    contentHash: string,
    anonymizedSourceText: string,
    result: SimplificationResult,
  ): Promise<void> {
    this.entries.set(contentHash, result);
    this.savedSourceText = anonymizedSourceText;
    return Promise.resolve();
  }

  deleteExpired(): Promise<number> {
    return Promise.resolve(0);
  }
}

const ANSWER_WITH_MARKER: SimplificationResult = {
  isJuridico: true,
  citizenTranslation: 'O inquilino de CPF [DADO_PESSOAL_1] deve pagar.',
  executiveSummary: 'Cobrança para [DADO_PESSOAL_1].',
  actionsAndDeadlines: [
    { description: 'Pagar a dívida de [DADO_PESSOAL_1]', deadline: '5 dias' },
  ],
  glossary: [{ term: 'Locatário', definition: 'Quem aluga o imóvel' }],
};

const NON_LEGAL_ANSWER: SimplificationResult = {
  isJuridico: false,
  citizenTranslation: '',
  executiveSummary: '',
  actionsAndDeadlines: [],
  glossary: [],
};

describe('SimplifyTextUseCase', () => {
  const text = 'O locatário, CPF 538.294.176-03, deve purgar a mora.';

  it('envia para a IA o texto sem os dados pessoais', async () => {
    const engine = new FakeAIEngine(ANSWER_WITH_MARKER);
    const useCase = new SimplifyTextUseCase(engine, new FakeCache());

    await useCase.execute(text);

    expect(engine.receivedText).not.toContain('538.294.176-03');
    expect(engine.receivedText).toContain('[DADO_PESSOAL_1]');
  });

  it('devolve a resposta com os dados pessoais de volta', async () => {
    const useCase = new SimplifyTextUseCase(
      new FakeAIEngine(ANSWER_WITH_MARKER),
      new FakeCache(),
    );

    const { result } = await useCase.execute(text);

    expect(result.citizenTranslation).toBe(
      'O inquilino de CPF 538.294.176-03 deve pagar.',
    );
    expect(result.executiveSummary).toBe('Cobrança para 538.294.176-03.');
    expect(result.actionsAndDeadlines[0].description).toBe(
      'Pagar a dívida de 538.294.176-03',
    );
  });

  it('guarda no cache só o texto anonimizado', async () => {
    const cache = new FakeCache();
    const useCase = new SimplifyTextUseCase(
      new FakeAIEngine(ANSWER_WITH_MARKER),
      cache,
    );

    await useCase.execute(text);

    expect(cache.savedSourceText).not.toContain('538.294.176-03');
    expect(cache.savedSourceText).toContain('[DADO_PESSOAL_1]');
  });

  it('na segunda vez usa o cache e não chama a IA de novo', async () => {
    const engine = new FakeAIEngine(ANSWER_WITH_MARKER);
    const useCase = new SimplifyTextUseCase(engine, new FakeCache());

    await useCase.execute(text);
    await useCase.execute(text);

    expect(engine.calls).toBe(1);
  });

  it('não guarda no cache a resposta do modelo reserva', async () => {
    const engine = new FakeAIEngine(ANSWER_WITH_MARKER);
    engine.fromFallback = true;
    const cache = new FakeCache();
    const useCase = new SimplifyTextUseCase(engine, cache);

    const { result } = await useCase.execute(text);

    expect(result.citizenTranslation).toContain('538.294.176-03');
    expect(cache.savedSourceText).toBe('');
  });

  it('depois de uma resposta do reserva, o mesmo texto chama a IA de novo', async () => {
    const engine = new FakeAIEngine(ANSWER_WITH_MARKER);
    engine.fromFallback = true;
    const useCase = new SimplifyTextUseCase(engine, new FakeCache());

    await useCase.execute(text);
    engine.fromFallback = false;
    const outcome = await useCase.executeWithHistory(text);
    await useCase.execute(text);

    expect(engine.calls).toBe(2);
    expect(outcome.history.wasCacheHit).toBe(false);
  });

  it('reaproveita o cache para outra pessoa, com o CPF dela', async () => {
    const engine = new FakeAIEngine(ANSWER_WITH_MARKER);
    const useCase = new SimplifyTextUseCase(engine, new FakeCache());
    const otherPerson = 'O locatário, CPF 111.444.777-35, deve purgar a mora.';

    await useCase.execute(text);
    const { result } = await useCase.execute(otherPerson);

    expect(engine.calls).toBe(1);
    expect(result.citizenTranslation).toBe(
      'O inquilino de CPF 111.444.777-35 deve pagar.',
    );
  });

  describe('métricas e aviso', () => {
    it('sempre devolve o aviso de IA', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(ANSWER_WITH_MARKER),
        new FakeCache(),
      );

      const response = await useCase.execute(text);

      expect(response.aiDisclaimer).toBe(AI_DISCLAIMER);
    });

    it('conta caracteres do original e da tradução já com o CPF de volta', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(ANSWER_WITH_MARKER),
        new FakeCache(),
      );

      const { metrics } = await useCase.execute(text);

      expect(metrics.originalChars).toBe(CharacterCounter.count(text));
      expect(metrics.simplifiedChars).toBe(
        CharacterCounter.count('O inquilino de CPF 538.294.176-03 deve pagar.'),
      );
    });

    it('calcula a legibilidade do original e da tradução', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(ANSWER_WITH_MARKER),
        new FakeCache(),
      );

      const { metrics } = await useCase.execute(text);

      expect(metrics.originalReadability).toBe(ReadabilityIndex.compute(text));
      expect(metrics.simplifiedReadability).toBe(
        ReadabilityIndex.compute(
          'O inquilino de CPF 538.294.176-03 deve pagar.',
        ),
      );
    });

    it('também devolve métricas e aviso quando vem do cache', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(ANSWER_WITH_MARKER),
        new FakeCache(),
      );

      await useCase.execute(text);
      const fromCache = await useCase.execute(text);

      expect(fromCache.aiDisclaimer).toBe(AI_DISCLAIMER);
      expect(fromCache.metrics.simplifiedChars).toBeGreaterThan(0);
    });
  });

  describe('recusas', () => {
    it('recusa texto vazio sem chamar a IA', async () => {
      const engine = new FakeAIEngine(ANSWER_WITH_MARKER);
      const useCase = new SimplifyTextUseCase(engine, new FakeCache());

      await expect(useCase.execute('   ')).rejects.toThrow(
        UnreadableInputError,
      );
      expect(engine.calls).toBe(0);
    });

    it('recusa letras aleatórias sem chamar a IA', async () => {
      const engine = new FakeAIEngine(ANSWER_WITH_MARKER);
      const useCase = new SimplifyTextUseCase(engine, new FakeCache());

      await expect(useCase.execute('asdkjhaskd kjhasd')).rejects.toThrow(
        UnreadableInputError,
      );
      expect(engine.calls).toBe(0);
    });

    it('recusa conteúdo que a IA diz não ser jurídico', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(NON_LEGAL_ANSWER),
        new FakeCache(),
      );

      await expect(
        useCase.execute('Bata os ovos com o açúcar por 5 minutos.'),
      ).rejects.toThrow(NonLegalContentError);
    });

    it('não guarda no cache o conteúdo não jurídico', async () => {
      const engine = new FakeAIEngine(NON_LEGAL_ANSWER);
      const useCase = new SimplifyTextUseCase(engine, new FakeCache());
      const recipe = 'Bata os ovos com o açúcar por 5 minutos.';

      await expect(useCase.execute(recipe)).rejects.toThrow();
      await expect(useCase.execute(recipe)).rejects.toThrow();

      expect(engine.calls).toBe(2);
    });
  });

  describe('detalhes para o histórico', () => {
    it('entrega texto e resultado anonimizados, com o mapa dos dados', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(ANSWER_WITH_MARKER),
        new FakeCache(),
      );

      const { history } = await useCase.executeWithHistory(text);

      expect(history.anonymizedSourceText).not.toContain('538.294.176-03');
      expect(history.anonymizedResult.citizenTranslation).toContain(
        '[DADO_PESSOAL_1]',
      );
      expect(history.replacements).toEqual({
        '[DADO_PESSOAL_1]': '538.294.176-03',
      });
    });

    it('na primeira vez marca que chamou a IA e mede o tempo', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(ANSWER_WITH_MARKER),
        new FakeCache(),
      );

      const { history } = await useCase.executeWithHistory(text);

      expect(history.wasCacheHit).toBe(false);
      expect(history.processingTimeMs).toBeGreaterThanOrEqual(0);
    });

    it('vindo do cache, marca o acerto e não tem tempo de IA', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine(ANSWER_WITH_MARKER),
        new FakeCache(),
      );

      await useCase.executeWithHistory(text);
      const { history } = await useCase.executeWithHistory(text);

      expect(history.wasCacheHit).toBe(true);
      expect(history.processingTimeMs).toBeNull();
    });

    it('devolve o assunto sem trocar os marcadores', async () => {
      const useCase = new SimplifyTextUseCase(
        new FakeAIEngine({
          ...ANSWER_WITH_MARKER,
          subject: 'Cobrança de aluguel',
        }),
        new FakeCache(),
      );

      const { response } = await useCase.executeWithHistory(text);

      expect(response.result.subject).toBe('Cobrança de aluguel');
    });
  });
});
