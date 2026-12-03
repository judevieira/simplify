import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { DocumentNotFoundError } from '../../domain/document/document-not-found.error';
import {
  FakeEncryptor,
  InMemoryConversations,
  InMemoryDocuments,
  InMemoryFeedbacks,
  outcomeWith,
} from '../../testing/fakes';
import { GetDocumentUseCase } from './get-document.use-case';
import { ListDocumentsUseCase } from './list-documents.use-case';
import { RateDocumentUseCase } from './rate-document.use-case';
import { SaveDocumentUseCase } from './save-document.use-case';

describe('histórico de documentos', () => {
  let conversations: InMemoryConversations;
  let documents: InMemoryDocuments;
  let save: SaveDocumentUseCase;
  let feedbacks: InMemoryFeedbacks;

  function getDocument(): GetDocumentUseCase {
    return new GetDocumentUseCase(documents, feedbacks, new FakeEncryptor());
  }

  beforeEach(() => {
    conversations = new InMemoryConversations();
    documents = new InMemoryDocuments(conversations);
    feedbacks = new InMemoryFeedbacks();
    save = new SaveDocumentUseCase(
      conversations,
      documents,
      new FakeEncryptor(),
    );
  });

  describe('ListDocumentsUseCase', () => {
    it('lista os documentos da pasta, do mais antigo para o mais novo', async () => {
      const first = await save.execute({
        userId: 'maria',
        inputType: 'PDF',
        outcome: outcomeWith('Aluguel'),
      });
      await save.execute({
        userId: 'maria',
        conversationId: first.conversationId,
        inputType: 'TEXT',
        outcome: outcomeWith('Multa'),
      });
      const useCase = new ListDocumentsUseCase(conversations, documents);

      const list = await useCase.execute('maria', first.conversationId);

      expect(list.map((d) => d.title)).toEqual(['Aluguel', 'Multa']);
      expect(list[0]).not.toHaveProperty('translationPayload');
    });

    it('recusa a pasta de outra pessoa', async () => {
      const fromJoao = await conversations.create('joao', 'Do João');
      const useCase = new ListDocumentsUseCase(conversations, documents);

      await expect(useCase.execute('maria', fromJoao.id)).rejects.toThrow(
        ConversationNotFoundError,
      );
    });
  });

  describe('GetDocumentUseCase', () => {
    it('abre o documento com os dados pessoais de volta', async () => {
      const ref = await save.execute({
        userId: 'maria',
        inputType: 'PDF',
        outcome: outcomeWith('Cobrança'),
      });
      const useCase = getDocument();

      const view = await useCase.execute('maria', ref.documentId);

      expect(view.result.citizenTranslation).toBe(
        'O CPF 538.294.176-03 deve pagar.',
      );
      expect(view.sourceText).toContain('538.294.176-03');
      expect(view).not.toHaveProperty('anonymizationMap');
    });

    it('devolve as métricas e o aviso de IA', async () => {
      const ref = await save.execute({
        userId: 'maria',
        inputType: 'PDF',
        outcome: outcomeWith('Cobrança'),
      });
      const useCase = getDocument();

      const view = await useCase.execute('maria', ref.documentId);

      expect(view.metrics).toMatchObject({
        originalChars: 50,
        simplifiedChars: 32,
        simplifiedReadability: 60,
      });
      expect(view.aiDisclaimer).toContain('inteligência artificial');
    });

    it('recusa o documento de outra pessoa', async () => {
      const ref = await save.execute({
        userId: 'joao',
        inputType: 'PDF',
        outcome: outcomeWith('Do João'),
      });
      const useCase = getDocument();

      await expect(useCase.execute('maria', ref.documentId)).rejects.toThrow(
        DocumentNotFoundError,
      );
    });

    it('mostra o feedback dado ao documento, ou null se ainda não houver', async () => {
      const ref = await save.execute({
        userId: 'maria',
        inputType: 'PDF',
        outcome: outcomeWith('Cobrança'),
      });

      expect(
        (await getDocument().execute('maria', ref.documentId)).feedback,
      ).toBeNull();
      await feedbacks.save(ref.documentId, false);
      expect(
        (await getDocument().execute('maria', ref.documentId)).feedback,
      ).toBe(false);
    });
  });

  describe('RateDocumentUseCase', () => {
    it('guarda a avaliação e permite trocar de ideia', async () => {
      const ref = await save.execute({
        userId: 'maria',
        inputType: 'PDF',
        outcome: outcomeWith('Cobrança'),
      });
      const useCase = new RateDocumentUseCase(documents, feedbacks);

      await useCase.execute('maria', ref.documentId, true);
      await useCase.execute('maria', ref.documentId, false);

      expect(feedbacks.items.get(ref.documentId)).toBe(false);
    });

    it('recusa avaliar o documento de outra pessoa', async () => {
      const ref = await save.execute({
        userId: 'joao',
        inputType: 'PDF',
        outcome: outcomeWith('Do João'),
      });
      const useCase = new RateDocumentUseCase(documents, feedbacks);

      await expect(
        useCase.execute('maria', ref.documentId, true),
      ).rejects.toThrow(DocumentNotFoundError);
      expect(feedbacks.items.size).toBe(0);
    });
  });
});
