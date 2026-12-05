import { Injectable } from '@nestjs/common';
import { AI_DISCLAIMER } from '@simplify/shared';
import { PersonalDataRestorer } from '../../domain/anonymization/personal-data-restorer';
import { ClarificationQueryRepository } from '../../domain/clarification/clarification-query.repository';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { DataEncryptor } from '../../domain/security/data-encryptor';
import { ClarificationView } from './clarification-view';

@Injectable()
export class ListClarificationsUseCase {
  constructor(
    private readonly conversations: ConversationRepository,
    private readonly queries: ClarificationQueryRepository,
    private readonly encryptor: DataEncryptor,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
  ): Promise<ClarificationView[]> {
    const conversation = await this.conversations.findByIdForUser(
      conversationId,
      userId,
    );
    if (conversation === null) {
      throw new ConversationNotFoundError();
    }

    const saved = await this.queries.listByConversation(conversationId);
    return saved.map((query) => {
      const restorer = new PersonalDataRestorer(
        JSON.parse(this.encryptor.decrypt(query.anonymizationMap)) as Record<
          string,
          string
        >,
      );
      return {
        id: query.id,
        question: restorer.restoreText(query.question),
        answer: restorer.restoreText(query.answer),
        wasRefused: query.wasRefused,
        createdAt: query.createdAt,
        aiDisclaimer: AI_DISCLAIMER,
      };
    });
  }
}
