import { Injectable } from '@nestjs/common';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';

/**
 * Apaga uma conversa do usuário, com os documentos e as perguntas dela.
 * É definitivo. Conversa de outra pessoa responde "não encontrada" (RNF-02).
 */
@Injectable()
export class DeleteConversationUseCase {
  constructor(private readonly conversations: ConversationRepository) {}

  async execute(userId: string, id: string): Promise<void> {
    const deleted = await this.conversations.deleteForUser(id, userId);
    if (!deleted) {
      throw new ConversationNotFoundError();
    }
  }
}
