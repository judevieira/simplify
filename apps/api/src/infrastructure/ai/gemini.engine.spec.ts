import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClarificationResult, SimplificationResult } from '@simplify/shared';
import { AIEngineUnavailableError } from '../../domain/ai/ai-engine-unavailable.error';
import { ClarificationContext } from '../../domain/ai/clarification-context';
import { CLARIFICATION_INSTRUCTION } from './gemini-clarification.prompt';
import { GeminiEngine } from './gemini.engine';

const RESULT: SimplificationResult = {
  isJuridico: true,
  citizenTranslation: 'Você deve pagar o aluguel até o dia 5.',
  executiveSummary: 'Contrato de aluguel.',
  actionsAndDeadlines: [
    { description: 'Pagar o aluguel', deadline: 'até o dia 5' },
  ],
  glossary: [{ term: 'Locatário', definition: 'Quem aluga o imóvel' }],
};

function geminiAnswer(body: unknown): Response {
  const payload = {
    candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }],
  };
  return new Response(JSON.stringify(payload), { status: 200 });
}

function httpError(status: number): Response {
  return new Response('{}', { status });
}

describe('GeminiEngine', () => {
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let engine: GeminiEngine;

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    engine = new GeminiEngine(
      new ConfigService({
        GEMINI_API_KEY: 'chave-de-teste',
        GEMINI_MODEL: 'modelo-principal',
        GEMINI_FALLBACK_MODEL: 'modelo-reserva',
      }),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function calledUrl(callIndex: number): string {
    const input = fetchMock.mock.calls[callIndex][0];
    return input instanceof Request ? input.url : input.toString();
  }

  it('devolve a resposta do modelo principal quando ele funciona', async () => {
    fetchMock.mockResolvedValueOnce(geminiAnswer(RESULT));

    await expect(engine.simplify('texto')).resolves.toEqual({
      result: RESULT,
      fromFallback: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(calledUrl(0)).toContain('modelo-principal');
  });

  it('usa o modelo reserva quando o principal responde 503', async () => {
    fetchMock
      .mockResolvedValueOnce(httpError(503))
      .mockResolvedValueOnce(geminiAnswer(RESULT));

    await expect(engine.simplify('texto')).resolves.toEqual({
      result: RESULT,
      fromFallback: true,
    });
    expect(calledUrl(1)).toContain('modelo-reserva');
  });

  it('usa o modelo reserva quando o principal devolve um JSON fora do formato', async () => {
    fetchMock
      .mockResolvedValueOnce(geminiAnswer({ qualquer: 'coisa' }))
      .mockResolvedValueOnce(geminiAnswer(RESULT));

    await expect(engine.simplify('texto')).resolves.toEqual({
      result: RESULT,
      fromFallback: true,
    });
  });

  it('lança AIEngineUnavailableError quando os dois modelos falham', async () => {
    fetchMock
      .mockResolvedValueOnce(httpError(503))
      .mockResolvedValueOnce(httpError(503));

    await expect(engine.simplify('texto')).rejects.toBeInstanceOf(
      AIEngineUnavailableError,
    );
  });

  it('converte "\\n" escrito como texto em quebra de linha na tradução', async () => {
    fetchMock.mockResolvedValueOnce(
      geminiAnswer({
        ...RESULT,
        citizenTranslation: 'Primeiro parágrafo.\\n\\nSegundo parágrafo.',
      }),
    );

    const { result } = await engine.simplify('texto');

    expect(result.citizenTranslation).toBe(
      'Primeiro parágrafo.\n\nSegundo parágrafo.',
    );
  });

  it('mantém as quebras de linha que já vieram corretas', async () => {
    const translation = 'Primeiro parágrafo.\n\nSegundo parágrafo.';
    fetchMock.mockResolvedValueOnce(
      geminiAnswer({ ...RESULT, citizenTranslation: translation }),
    );

    const { result } = await engine.simplify('texto');

    expect(result.citizenTranslation).toBe(translation);
  });

  it('devolve o assunto quando o modelo envia', async () => {
    fetchMock.mockResolvedValueOnce(
      geminiAnswer({ ...RESULT, subject: 'Contrato de aluguel' }),
    );

    const { result } = await engine.simplify('texto');

    expect(result.subject).toBe('Contrato de aluguel');
  });

  it('usa o modelo reserva quando o assunto não é texto', async () => {
    fetchMock
      .mockResolvedValueOnce(geminiAnswer({ ...RESULT, subject: 42 }))
      .mockResolvedValueOnce(geminiAnswer(RESULT));

    await expect(engine.simplify('texto')).resolves.toEqual({
      result: RESULT,
      fromFallback: true,
    });
  });

  it('lança AIEngineUnavailableError quando a conexão falha', async () => {
    fetchMock.mockRejectedValue(new Error('timeout'));

    await expect(engine.simplify('texto')).rejects.toBeInstanceOf(
      AIEngineUnavailableError,
    );
  });

  describe('clarify', () => {
    const CONTEXT: ClarificationContext = {
      documents: [
        { title: 'Contrato de aluguel', text: 'O locatário pagará.' },
      ],
      history: [],
      question: 'o que é locatário?',
    };
    const ANSWER: ClarificationResult = {
      wasRefused: false,
      answer: 'Locatário é quem aluga o imóvel.',
    };

    function sentBody(callIndex: number): {
      systemInstruction: { parts: { text: string }[] };
      contents: { parts: { text: string }[] }[];
    } {
      const init = fetchMock.mock.calls[callIndex][1];
      return JSON.parse(init?.body as string) as ReturnType<typeof sentBody>;
    }

    it('envia o prompt de esclarecimento e o contexto montado com tags', async () => {
      fetchMock.mockResolvedValueOnce(geminiAnswer(ANSWER));

      await expect(engine.clarify(CONTEXT)).resolves.toEqual(ANSWER);

      const body = sentBody(0);
      expect(body.systemInstruction.parts[0].text).toBe(
        CLARIFICATION_INSTRUCTION,
      );
      expect(body.contents[0].parts[0].text).toContain(
        '<pergunta>o que é locatário?</pergunta>',
      );
    });

    it('devolve a recusa marcada pela IA', async () => {
      const refusal = { wasRefused: true, answer: 'Procure a Defensoria.' };
      fetchMock.mockResolvedValueOnce(geminiAnswer(refusal));

      await expect(engine.clarify(CONTEXT)).resolves.toEqual(refusal);
    });

    it('usa o modelo reserva quando a resposta vem vazia', async () => {
      fetchMock
        .mockResolvedValueOnce(geminiAnswer({ wasRefused: false, answer: ' ' }))
        .mockResolvedValueOnce(geminiAnswer(ANSWER));

      await expect(engine.clarify(CONTEXT)).resolves.toEqual(ANSWER);
      expect(calledUrl(1)).toContain('modelo-reserva');
    });

    it('lança AIEngineUnavailableError quando os dois modelos devolvem formato errado', async () => {
      fetchMock
        .mockResolvedValueOnce(geminiAnswer({ answer: 'sem wasRefused' }))
        .mockResolvedValueOnce(geminiAnswer({ wasRefused: 'não' }));

      await expect(engine.clarify(CONTEXT)).rejects.toBeInstanceOf(
        AIEngineUnavailableError,
      );
    });

    it('converte "\\n" escrito como texto em quebra de linha na resposta', async () => {
      fetchMock.mockResolvedValueOnce(
        geminiAnswer({ wasRefused: false, answer: 'Um.\\n\\nDois.' }),
      );

      const result = await engine.clarify(CONTEXT);

      expect(result.answer).toBe('Um.\n\nDois.');
    });
  });
});
