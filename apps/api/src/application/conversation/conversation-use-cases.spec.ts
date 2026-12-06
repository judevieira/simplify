import { Conversation } from '../../domain/conversation/conversation';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { InvalidConversationTitleError } from '../../domain/conversation/invalid-conversation-title.error';
import { CreateConversationUseCase } from './create-conversation.use-case';
import { DeleteConversationUseCase } from './delete-conversation.use-case';
import { ListConversationsUseCase } from './list-conversations.use-case';
import { RenameConversationUseCase } from './rename-conversation.use-case';

const CREATED_AT = new Date('2026-12-01T12:00:00Z');

class InMemoryConversationRepository extends ConversationRepository {
  readonly conversations: Conversation[] = [];
  lookups = 0;

  create(userId: string, title: string): Promise<Conversation> {
    const conversation: Conversation = {
      id: `conv-${this.conversations.length + 1}`,
      userId,
      title,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    };
    this.conversations.push(conversation);
    return Promise.resolve(conversation);
  }

  listByUser(userId: string): Promise<Conversation[]> {
    return Promise.resolve(
      this.conversations.filter((c) => c.userId === userId),
    );
  }

  findByIdForUser(id: string, userId: string): Promise<Conversation | null> {
    this.lookups++;
    return Promise.resolve(
      this.conversations.find((c) => c.id === id && c.userId === userId) ??
        null,
    );
  }

  rename(id: string, title: string): Promise<Conversation> {
    const conversation = this.conversations.find((c) => c.id === id)!;
    conversation.title = title;
    return Promise.resolve(conversation);
  }

  deleteForUser(id: string, userId: string): Promise<boolean> {
    const index = this.conversations.findIndex(
      (c) => c.id === id && c.userId === userId,
    );
    if (index === -1) {
      return Promise.resolve(false);
    }
    this.conversations.splice(index, 1);
    return Promise.resolve(true);
  }
}

describe('casos de uso de conversas', () => {
  let repository: InMemoryConversationRepository;
  let maria: Conversation;
  let joao: Conversation;

  beforeEach(async () => {
    repository = new InMemoryConversationRepository();
    maria = await repository.create('maria', 'Aluguel');
    joao = await repository.create('joao', 'Processo do João');
  });

  describe('CreateConversationUseCase', () => {
    it('cria a conversa para o usuário certo, com título limpo', async () => {
      const useCase = new CreateConversationUseCase(repository);

      const view = await useCase.execute('maria', '  Trabalho  ');

      expect(view.title).toBe('Trabalho');
      expect(repository.conversations.at(-1)?.userId).toBe('maria');
    });

    it('não devolve o userId na resposta', async () => {
      const useCase = new CreateConversationUseCase(repository);

      const view = await useCase.execute('maria', 'Trabalho');

      expect(view).not.toHaveProperty('userId');
    });

    it('recusa título inválido sem gravar nada', async () => {
      const useCase = new CreateConversationUseCase(repository);

      await expect(useCase.execute('maria', '   ')).rejects.toThrow(
        InvalidConversationTitleError,
      );
      expect(repository.conversations).toHaveLength(2);
    });
  });

  describe('ListConversationsUseCase', () => {
    it('lista só as conversas do próprio usuário', async () => {
      const useCase = new ListConversationsUseCase(repository);

      const views = await useCase.execute('maria');

      expect(views.map((v) => v.id)).toEqual([maria.id]);
    });
  });

  describe('DeleteConversationUseCase', () => {
    it('apaga a própria conversa e mantém as outras', async () => {
      await new DeleteConversationUseCase(repository).execute(
        'maria',
        maria.id,
      );

      expect(repository.conversations.map((c) => c.id)).toEqual([joao.id]);
    });

    it('não apaga a conversa de outro usuário', async () => {
      await expect(
        new DeleteConversationUseCase(repository).execute('maria', joao.id),
      ).rejects.toThrow(ConversationNotFoundError);
      expect(repository.conversations).toContain(joao);
    });
  });

  describe('RenameConversationUseCase', () => {
    it('renomeia a própria conversa', async () => {
      const useCase = new RenameConversationUseCase(repository);

      const view = await useCase.execute('maria', maria.id, ' Aluguel 2026 ');

      expect(view.title).toBe('Aluguel 2026');
    });

    it('não renomeia a conversa de outro usuário', async () => {
      const useCase = new RenameConversationUseCase(repository);

      await expect(useCase.execute('maria', joao.id, 'Peguei')).rejects.toThrow(
        ConversationNotFoundError,
      );
      expect(joao.title).toBe('Processo do João');
    });

    it('recusa título inválido antes de consultar o repositório', async () => {
      const useCase = new RenameConversationUseCase(repository);

      await expect(useCase.execute('maria', maria.id, '')).rejects.toThrow(
        InvalidConversationTitleError,
      );
      expect(repository.lookups).toBe(0);
    });
  });
});
