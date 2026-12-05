import { Injectable } from '@nestjs/common';
import { AI_DISCLAIMER } from '@simplify/shared';
import { AIEngineStrategy } from '../../domain/ai/ai-engine.strategy';
import { Anonymizer } from '../../domain/anonymization/anonymizer';
import { ClarificationQuestion } from '../../domain/clarification/clarification-question';
import { ClarificationQueryRepository } from '../../domain/clarification/clarification-query.repository';
import { EmptyConversationError } from '../../domain/clarification/empty-conversation.error';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { DataEncryptor } from '../../domain/security/data-encryptor';
import { ClarificationContextBuilder } from './clarification-context.builder';
import { ClarificationView } from './clarification-view';

@Injectable()
export class AskClarificationUseCase {
  constructor(
    private readonly conversations: ConversationRepository,
    private readonly contextBuilder: ClarificationContextBuilder,
    private readonly ai: AIEngineStrategy,
    private readonly queries: ClarificationQueryRepository,
    private readonly encryptor: DataEncryptor,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
    rawQuestion: string,
  ): Promise<ClarificationView> {
    const question = ClarificationQuestion.normalize(rawQuestion);

    const conversation = await this.conversations.findByIdForUser(
      conversationId,
      userId,
    );
    if (conversation === null) {
      throw new ConversationNotFoundError();
    }

    const { context, anonymizer } = await this.contextBuilder.build(
      conversationId,
      question,
    );
    if (context.documents.length === 0) {
      throw new EmptyConversationError();
    }

    const result = await this.ai.clarify(context);

    const saved = await this.queries.create({
      conversationId,
      question: context.question,
      answer: result.answer,
      wasRefused: result.wasRefused,
      anonymizationMap: this.encryptUsedMarkers(anonymizer, [
        context.question,
        result.answer,
      ]),
    });

    return {
      id: saved.id,
      question,
      answer: anonymizer.restore(result.answer),
      wasRefused: result.wasRefused,
      createdAt: saved.createdAt,
      aiDisclaimer: AI_DISCLAIMER,
    };
  }

  /** Guarda só os marcadores que aparecem na pergunta ou na resposta (minimização). */
  private encryptUsedMarkers(anonymizer: Anonymizer, texts: string[]): string {
    const used: Record<string, string> = {};
    for (const [marker, original] of anonymizer.getReplacements()) {
      if (texts.some((text) => text.includes(marker))) {
        used[marker] = original;
      }
    }
    return this.encryptor.encrypt(JSON.stringify(used));
  }
}
