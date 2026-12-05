import { ClarificationHistory } from '../../domain/clarification/clarification-history';
import {
  documentWith,
  FakeEncryptor,
  InMemoryClarificationQueries,
  InMemoryDocuments,
} from '../../testing/fakes';
import { ClarificationContextBuilder } from './clarification-context.builder';

const CONVERSATION = 'conv-1';
const CPF_ANA = '538.294.176-03';
const CPF_BRUNO = '111.444.777-35';

describe('ClarificationContextBuilder', () => {
  let encryptor: FakeEncryptor;
  let documents: InMemoryDocuments;
  let queries: InMemoryClarificationQueries;
  let builder: ClarificationContextBuilder;

  beforeEach(() => {
    encryptor = new FakeEncryptor();
    documents = new InMemoryDocuments();
    queries = new InMemoryClarificationQueries();
    builder = new ClarificationContextBuilder(documents, queries, encryptor);
  });

  function saveDocument(
    title: string,
    anonymizedSourceText: string,
    map: Record<string, string>,
  ): Promise<unknown> {
    return documents.create(
      documentWith(CONVERSATION, title, anonymizedSourceText, map, encryptor),
    );
  }

  function saveExchange(
    question: string,
    answer: string,
    map: Record<string, string> = {},
  ): Promise<unknown> {
    return queries.create({
      conversationId: CONVERSATION,
      question,
      answer,
      wasRefused: false,
      anonymizationMap: encryptor.encrypt(JSON.stringify(map)),
    });
  }

  it('dá marcadores diferentes a dados diferentes que tinham o mesmo marcador em documentos distintos', async () => {
    await saveDocument('Contrato', 'Locatária: CPF [DADO_PESSOAL_1].', {
      '[DADO_PESSOAL_1]': CPF_ANA,
    });
    await saveDocument('Notificação', 'Fiador: CPF [DADO_PESSOAL_1].', {
      '[DADO_PESSOAL_1]': CPF_BRUNO,
    });

    const { context, anonymizer } = await builder.build(CONVERSATION, 'quem?');

    expect(context.documents.map((d) => d.text)).toEqual([
      'Locatária: CPF [DADO_PESSOAL_1].',
      'Fiador: CPF [DADO_PESSOAL_2].',
    ]);
    expect(anonymizer.restore('[DADO_PESSOAL_2]')).toBe(CPF_BRUNO);
  });

  it('usa o mesmo marcador quando o mesmo dado aparece em dois documentos', async () => {
    await saveDocument('Contrato', 'CPF [DADO_PESSOAL_1].', {
      '[DADO_PESSOAL_1]': CPF_ANA,
    });
    await saveDocument(
      'Notificação',
      'E-mail [DADO_PESSOAL_1], CPF [DADO_PESSOAL_2].',
      {
        '[DADO_PESSOAL_1]': 'ana@email.com',
        '[DADO_PESSOAL_2]': CPF_ANA,
      },
    );

    const { context } = await builder.build(CONVERSATION, 'quem?');

    expect(context.documents[1].text).toBe(
      'E-mail [DADO_PESSOAL_2], CPF [DADO_PESSOAL_1].',
    );
  });

  it('anonimiza a pergunta com o mesmo mapa dos documentos', async () => {
    await saveDocument('Contrato', 'CPF [DADO_PESSOAL_1].', {
      '[DADO_PESSOAL_1]': CPF_ANA,
    });

    const { context } = await builder.build(
      CONVERSATION,
      `o CPF ${CPF_ANA} é de quem?`,
    );

    expect(context.question).toBe('o CPF [DADO_PESSOAL_1] é de quem?');
  });

  it('reescreve o histórico salvo com a numeração do contexto atual', async () => {
    await saveDocument('Contrato', 'CPF [DADO_PESSOAL_1].', {
      '[DADO_PESSOAL_1]': CPF_ANA,
    });
    await saveExchange(
      'de quem é o CPF [DADO_PESSOAL_1]?',
      'O CPF [DADO_PESSOAL_1] é do fiador.',
      { '[DADO_PESSOAL_1]': CPF_BRUNO },
    );

    const { context } = await builder.build(CONVERSATION, 'e ele paga o quê?');

    expect(context.history).toEqual([
      {
        question: 'de quem é o CPF [DADO_PESSOAL_2]?',
        answer: 'O CPF [DADO_PESSOAL_2] é do fiador.',
      },
    ]);
  });

  it(`envia só as últimas ${ClarificationHistory.CONTEXT_LIMIT} trocas, em ordem`, async () => {
    await saveDocument('Contrato', 'Texto.', {});
    for (let i = 1; i <= 12; i++) {
      await saveExchange(`pergunta ${i}`, `resposta ${i}`);
    }

    const { context } = await builder.build(CONVERSATION, 'nova');

    expect(context.history).toHaveLength(10);
    expect(context.history[0].question).toBe('pergunta 3');
    expect(context.history[9].question).toBe('pergunta 12');
  });

  it('mantém os títulos e a ordem de envio dos documentos', async () => {
    await saveDocument('Contrato de aluguel', 'Primeiro.', {});
    await saveDocument('Notificação de atraso', 'Segundo.', {});

    const { context } = await builder.build(CONVERSATION, 'o que é?');

    expect(context.documents).toEqual([
      { title: 'Contrato de aluguel', text: 'Primeiro.' },
      { title: 'Notificação de atraso', text: 'Segundo.' },
    ]);
  });

  it('restaura a resposta da IA com o mapa do contexto', async () => {
    await saveDocument('Contrato', 'A: [DADO_PESSOAL_1].', {
      '[DADO_PESSOAL_1]': CPF_ANA,
    });
    await saveDocument('Notificação', 'B: [DADO_PESSOAL_1].', {
      '[DADO_PESSOAL_1]': CPF_BRUNO,
    });

    const { anonymizer } = await builder.build(CONVERSATION, 'quem?');

    expect(
      anonymizer.restore('[DADO_PESSOAL_1] aluga e [DADO_PESSOAL_2] garante.'),
    ).toBe(`${CPF_ANA} aluga e ${CPF_BRUNO} garante.`);
  });
});
