import { Conversation } from '../../domain/conversation/conversation';

export interface ConversationView {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export function toView(conversation: Conversation): ConversationView {
  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
  };
}
