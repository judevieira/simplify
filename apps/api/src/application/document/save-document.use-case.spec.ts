import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import {
  FakeEncryptor,
  InMemoryConversations,
  InMemoryDocuments,
  outcomeWith,
} from '../../testing/fakes';
import { SaveDocumentUseCase } from './save-document.use-case';

describe('SaveDocumentUseCase', () => {
  let conversations: InMemoryConversations;
  let documents: InMemoryDocuments;
  let encryptor: FakeEncryptor;
  let useCase: SaveDocumentUseCase;

  beforeEach(() => {
    conversations = new InMemoryConversations();
    documents = new InMemoryDocuments(conversations);
    encryptor = new FakeEncryptor();
    useCase = new SaveDocumentUseCase(conversations, documents, encryptor);
  });

  it('sem conversa aberta, cria uma com o assunto como título', async () => {
    const ref = await useCase.execute({
      userId: 'maria',
      inputType: 'PDF',
      outcome: outcomeWith('Cobrança de aluguel'),
    });

    expect(conversations.items).toHaveLength(1);
    expect(conversations.items[0]).toMatchObject({
      userId: 'maria',
      title: 'Cobrança de aluguel',
    });
    expect(ref).toEqual({ documentId: 'doc-1', conversationId: 'conv-1' });
    expect(documents.items[0].title).toBe('Cobrança de aluguel');
  });

  it('com conversa aberta da pessoa, guarda nela sem criar outra', async () => {
    const open = await conversations.create('maria', 'Aluguel');

    const ref = await useCase.execute({
      userId: 'maria',
      conversationId: open.id,
      inputType: 'TEXT',
      outcome: outcomeWith('Multa contratual'),
    });

    expect(conversations.items).toHaveLength(1);
    expect(ref.conversationId).toBe(open.id);
    expect(documents.items[0].conversationId).toBe(open.id);
  });

  it('recusa a conversa de outra pessoa e não salva nada', async () => {
    const fromJoao = await conversations.create('joao', 'Do João');

    await expect(
      useCase.execute({
        userId: 'maria',
        conversationId: fromJoao.id,
        inputType: 'TEXT',
        outcome: outcomeWith('Qualquer'),
      }),
    ).rejects.toThrow(ConversationNotFoundError);
    expect(documents.items).toHaveLength(0);
  });

  it('guarda o mapa cifrado, e só ele tem o dado real', async () => {
    await useCase.execute({
      userId: 'maria',
      inputType: 'PDF',
      outcome: outcomeWith('Cobrança'),
    });

    const saved = documents.items[0];
    expect(saved.anonymizationMap).not.toContain('538.294.176-03');
    expect(JSON.parse(encryptor.decrypt(saved.anonymizationMap))).toEqual({
      '[DADO_PESSOAL_1]': '538.294.176-03',
    });
    expect(JSON.stringify(saved.translationPayload)).not.toContain(
      '538.294.176-03',
    );
    expect(saved.anonymizedSourceText).toContain('[DADO_PESSOAL_1]');
  });

  it('copia as métricas e os dados de cache e tempo', async () => {
    await useCase.execute({
      userId: 'maria',
      inputType: 'IMAGE',
      outcome: outcomeWith('Cobrança'),
    });

    expect(documents.items[0]).toMatchObject({
      inputType: 'IMAGE',
      wasCacheHit: false,
      processingTimeMs: 1200,
      originalChars: 50,
      simplifiedChars: 32,
      readabilityScore: 60,
    });
  });

  it('sem assunto, usa o título com a data', async () => {
    await useCase.execute({
      userId: 'maria',
      inputType: 'PDF',
      outcome: outcomeWith(undefined),
    });

    expect(conversations.items[0].title).toMatch(
      /^Documento de \d{2}\/\d{2}\/\d{4}$/,
    );
  });
});
