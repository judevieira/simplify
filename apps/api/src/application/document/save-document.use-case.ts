import { Injectable } from '@nestjs/common';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationTitle } from '../../domain/conversation/conversation-title';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { InputType } from '../../domain/document/saved-document';
import { SavedDocumentRepository } from '../../domain/document/saved-document.repository';
import { DataEncryptor } from '../../domain/security/data-encryptor';
import { SimplificationOutcome } from '../simplification-outcome';

export interface SaveDocumentCommand {
  userId: string;
  conversationId?: string;
  inputType: InputType;
  outcome: SimplificationOutcome;
}

export interface SavedDocumentRef {
  documentId: string;
  conversationId: string;
}

@Injectable()
export class SaveDocumentUseCase {
  constructor(
    private readonly conversations: ConversationRepository,
    private readonly documents: SavedDocumentRepository,
    private readonly encryptor: DataEncryptor,
  ) {}

  async execute(command: SaveDocumentCommand): Promise<SavedDocumentRef> {
    const { response, history } = command.outcome;
    const title = ConversationTitle.fromSubject(
      history.anonymizedResult.subject,
      new Date(),
    );
    const conversationId = await this.resolveConversation(
      command.userId,
      command.conversationId,
      title,
    );

    const document = await this.documents.create({
      conversationId,
      title,
      inputType: command.inputType,
      translationPayload: history.anonymizedResult,
      anonymizationMap: this.encryptor.encrypt(
        JSON.stringify(history.replacements),
      ),
      anonymizedSourceText: history.anonymizedSourceText,
      wasCacheHit: history.wasCacheHit,
      processingTimeMs: history.processingTimeMs,
      originalChars: response.metrics.originalChars,
      simplifiedChars: response.metrics.simplifiedChars,
      readabilityScore: response.metrics.simplifiedReadability,
    });

    return { documentId: document.id, conversationId };
  }

  private async resolveConversation(
    userId: string,
    conversationId: string | undefined,
    title: string,
  ): Promise<string> {
    if (conversationId === undefined) {
      const created = await this.conversations.create(userId, title);
      return created.id;
    }

    const existing = await this.conversations.findByIdForUser(
      conversationId,
      userId,
    );
    if (existing === null) {
      throw new ConversationNotFoundError();
    }
    return existing.id;
  }
}
