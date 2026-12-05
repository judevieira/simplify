import { ConversationView } from '@simplify/shared';
import { Conversation } from '../../domain/conversation/conversation';

export type { ConversationView };

export function toView(conversation: Conversation): ConversationView {
  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}
