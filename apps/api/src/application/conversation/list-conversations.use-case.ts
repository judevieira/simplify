import { Injectable } from '@nestjs/common';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { ConversationView, toView } from './conversation-view';

@Injectable()
export class ListConversationsUseCase {
  constructor(private readonly conversations: ConversationRepository) {}

  async execute(userId: string): Promise<ConversationView[]> {
    const conversations = await this.conversations.listByUser(userId);
    return conversations.map(toView);
  }
}
