import { Injectable } from '@nestjs/common';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationTitle } from '../../domain/conversation/conversation-title';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { ConversationView, toView } from './conversation-view';

@Injectable()
export class RenameConversationUseCase {
  constructor(private readonly conversations: ConversationRepository) {}

  async execute(
    userId: string,
    id: string,
    title: string,
  ): Promise<ConversationView> {
    const newTitle = ConversationTitle.normalize(title);
    const conversation = await this.conversations.findByIdForUser(id, userId);
    if (conversation === null) {
      throw new ConversationNotFoundError();
    }
    return toView(await this.conversations.rename(id, newTitle));
  }
}
