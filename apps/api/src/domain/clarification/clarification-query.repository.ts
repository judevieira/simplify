import {
  ClarificationQuery,
  NewClarificationQuery,
} from './clarification-query';

export abstract class ClarificationQueryRepository {
  abstract create(query: NewClarificationQuery): Promise<ClarificationQuery>;
  abstract listByConversation(
    conversationId: string,
  ): Promise<ClarificationQuery[]>;
  abstract listRecent(
    conversationId: string,
    limit: number,
  ): Promise<ClarificationQuery[]>;
}
