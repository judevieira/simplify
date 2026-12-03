import { Injectable } from '@nestjs/common';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { SavedDocumentSummary } from '../../domain/document/saved-document';
import { SavedDocumentRepository } from '../../domain/document/saved-document.repository';

@Injectable()
export class ListDocumentsUseCase {
  constructor(
    private readonly conversations: ConversationRepository,
    private readonly documents: SavedDocumentRepository,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
  ): Promise<SavedDocumentSummary[]> {
    const conversation = await this.conversations.findByIdForUser(
      conversationId,
      userId,
    );
    if (conversation === null) {
      throw new ConversationNotFoundError();
    }
    return this.documents.listByConversation(conversationId);
  }
}
