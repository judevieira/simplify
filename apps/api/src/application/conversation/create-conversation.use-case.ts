import { Injectable } from '@nestjs/common';
import { ConversationTitle } from '../../domain/conversation/conversation-title';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { ConversationView, toView } from './conversation-view';

@Injectable()
export class CreateConversationUseCase {
  constructor(private readonly conversations: ConversationRepository) {}

  async execute(userId: string, title: string): Promise<ConversationView> {
    const conversation = await this.conversations.create(
      userId,
      ConversationTitle.normalize(title),
    );
    return toView(conversation);
  }
}
