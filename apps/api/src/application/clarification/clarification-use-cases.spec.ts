import { AI_DISCLAIMER } from '@simplify/shared';
import { AIEngineUnavailableError } from '../../domain/ai/ai-engine-unavailable.error';
import { EmptyConversationError } from '../../domain/clarification/empty-conversation.error';
import { InvalidQuestionError } from '../../domain/clarification/invalid-question.error';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import {
  documentWith,
  FakeClarifyingAI,
  FakeEncryptor,
  InMemoryClarificationQueries,
  InMemoryConversations,
  InMemoryDocuments,
} from '../../testing/fakes';
import { AskClarificationUseCase } from './ask-clarification.use-case';
import { ClarificationContextBuilder } from './clarification-context.builder';
import { ListClarificationsUseCase } from './list-clarifications.use-case';

const CPF_ANA = '538.294.176-03';
const PHONE_ANA = '(11) 98765-4321';
const EMAIL_ANA = 'ana@email.com';

describe('perguntas de esclarecimento', () => {
  let conversations: InMemoryConversations;
  let documents: InMemoryDocuments;
  let queries: InMemoryClarificationQueries;
  let encryptor: FakeEncryptor;
  let ai: FakeClarifyingAI;
  let ask: AskClarificationUseCase;
  let list: ListClarificationsUseCase;
  let conversationId: string;

  beforeEach(async () => {
    conversations = new InMemoryConversations();
    documents = new InMemoryDocuments(conversations);
    queries = new InMemoryClarificationQueries();
    encryptor = new FakeEncryptor();
    ai = new FakeClarifyingAI();
    const builder = new ClarificationContextBuilder(
      documents,
      queries,
      encryptor,
    );
    ask = new AskClarificationUseCase(
      conversations,
      builder,
      ai,
      queries,
      encryptor,
    );
    list = new ListClarificationsUseCase(conversations, queries, encryptor);

    conversationId = (await conversations.create('maria', 'Aluguel')).id;
  });

  function addDocument(): Promise<unknown> {
    return documents.create(
      documentWith(
        conversationId,
        'Contrato de aluguel',
        'Locatária: CPF [DADO_PESSOAL_1], telefone [DADO_PESSOAL_2].',
        { '[DADO_PESSOAL_1]': CPF_ANA, '[DADO_PESSOAL_2]': PHONE_ANA },
        encryptor,
      ),
    );
  }

  function savedMap(index: number): Record<string, string> {
    return JSON.parse(
      encryptor.decrypt(queries.items[index].anonymizationMap),
    ) as Record<string, string>;
  }

  describe('perguntar', () => {
    it('responde com os dados reais e o aviso de IA', async () => {
      await addDocument();
      ai.answer = {
        wasRefused: false,
        answer: 'A locatária tem o CPF [DADO_PESSOAL_1].',
      };

      const view = await ask.execute('maria', conversationId, ' quem aluga? ');

      expect(view).toMatchObject({
        question: 'quem aluga?',
        answer: `A locatária tem o CPF ${CPF_ANA}.`,
        wasRefused: false,
        aiDisclaimer: AI_DISCLAIMER,
      });
    });

    it('não envia o CPF digitado na pergunta para a IA', async () => {
      await addDocument();

      await ask.execute('maria', conversationId, `de quem é o CPF ${CPF_ANA}?`);

      expect(ai.received[0].question).toBe('de quem é o CPF [DADO_PESSOAL_1]?');
    });

    it('salva pergunta e resposta anonimizadas, só com os marcadores usados', async () => {
      await addDocument();
      ai.answer = {
        wasRefused: false,
        answer: 'É a locatária, CPF [DADO_PESSOAL_1].',
      };

      await ask.execute('maria', conversationId, 'quem aluga?');

      expect(queries.items[0].answer).toBe(
        'É a locatária, CPF [DADO_PESSOAL_1].',
      );
      expect(savedMap(0)).toEqual({ '[DADO_PESSOAL_1]': CPF_ANA });
    });

    it('guarda a recusa marcada pela IA', async () => {
      await addDocument();
      ai.answer = { wasRefused: true, answer: 'Procure a Defensoria Pública.' };

      const view = await ask.execute('maria', conversationId, 'é abusivo?');

      expect(view.wasRefused).toBe(true);
      expect(queries.items[0].wasRefused).toBe(true);
    });

    it('a pergunta seguinte recebe a anterior no histórico', async () => {
      await addDocument();
      await ask.execute('maria', conversationId, 'o que é fiador?');

      await ask.execute('maria', conversationId, 'e ele paga o quê?');

      expect(ai.received[1].history).toEqual([
        { question: 'o que é fiador?', answer: 'Resposta da IA.' },
      ]);
    });

    it('pergunta inválida: recusa antes de consultar o banco ou a IA', async () => {
      await addDocument();

      await expect(
        ask.execute('maria', conversationId, '   '),
      ).rejects.toBeInstanceOf(InvalidQuestionError);
      expect(ai.received).toHaveLength(0);
    });

    it('pasta de outra pessoa: 404 sem chamar a IA', async () => {
      await addDocument();

      await expect(
        ask.execute('joao', conversationId, 'quem aluga?'),
      ).rejects.toBeInstanceOf(ConversationNotFoundError);
      expect(ai.received).toHaveLength(0);
    });

    it('pasta sem documento: recusa sem chamar a IA', async () => {
      await expect(
        ask.execute('maria', conversationId, 'quem aluga?'),
      ).rejects.toBeInstanceOf(EmptyConversationError);
      expect(ai.received).toHaveLength(0);
    });

    it('IA indisponível: não salva nada', async () => {
      await addDocument();
      ai.answer = new AIEngineUnavailableError('fora do ar');

      await expect(
        ask.execute('maria', conversationId, 'quem aluga?'),
      ).rejects.toBeInstanceOf(AIEngineUnavailableError);
      expect(queries.items).toHaveLength(0);
    });
  });

  describe('listar', () => {
    it('devolve o chat em ordem, com os dados reais', async () => {
      await addDocument();
      ai.answer = { wasRefused: false, answer: 'CPF [DADO_PESSOAL_1].' };
      await ask.execute('maria', conversationId, 'qual o CPF?');
      ai.answer = { wasRefused: true, answer: 'Procure um advogado.' };
      await ask.execute('maria', conversationId, `${EMAIL_ANA} deve assinar?`);

      const chat = await list.execute('maria', conversationId);

      expect(chat.map((c) => [c.question, c.answer, c.wasRefused])).toEqual([
        ['qual o CPF?', `CPF ${CPF_ANA}.`, false],
        [`${EMAIL_ANA} deve assinar?`, 'Procure um advogado.', true],
      ]);
    });

    it('pasta de outra pessoa: 404', async () => {
      await expect(list.execute('joao', conversationId)).rejects.toBeInstanceOf(
        ConversationNotFoundError,
      );
    });
  });
});
