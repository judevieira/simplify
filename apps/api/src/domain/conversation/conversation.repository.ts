import { Conversation } from './conversation';

export abstract class ConversationRepository {
  abstract create(userId: string, title: string): Promise<Conversation>;
  abstract listByUser(userId: string): Promise<Conversation[]>;
  abstract findByIdForUser(
    id: string,
    userId: string,
  ): Promise<Conversation | null>;
  abstract rename(id: string, title: string): Promise<Conversation>;
}
