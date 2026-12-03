import { Injectable } from '@nestjs/common';
import { SavedSimplificationResponse } from '@simplify/shared';
import { ConversationNotFoundError } from '../../domain/conversation/conversation-not-found.error';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { InputType } from '../../domain/document/saved-document';
import {
  SimplifyDocumentUseCase,
  UploadedDocument,
} from '../simplify-document.use-case';
import { SimplifyTextUseCase } from '../simplify-text.use-case';
import { SaveDocumentUseCase } from './save-document.use-case';

export interface SaveTarget {
  userId: string;
  conversationId?: string;
}

@Injectable()
export class SimplifyAndSaveUseCase {
  constructor(
    private readonly conversations: ConversationRepository,
    private readonly simplifyText: SimplifyTextUseCase,
    private readonly simplifyDocument: SimplifyDocumentUseCase,
    private readonly saveDocument: SaveDocumentUseCase,
  ) {}

  async fromText(
    text: string,
    target: SaveTarget,
  ): Promise<SavedSimplificationResponse> {
    await this.checkConversation(target);
    return this.simplifyAndSave(text, 'TEXT', target);
  }

  async fromFile(
    document: UploadedDocument,
    target: SaveTarget,
  ): Promise<SavedSimplificationResponse> {
    await this.checkConversation(target);
    const { format, text } = await this.simplifyDocument.extract(document);
    return this.simplifyAndSave(text, format, target);
  }

  private async checkConversation(target: SaveTarget): Promise<void> {
    if (target.conversationId === undefined) {
      return;
    }
    const conversation = await this.conversations.findByIdForUser(
      target.conversationId,
      target.userId,
    );
    if (conversation === null) {
      throw new ConversationNotFoundError();
    }
  }

  private async simplifyAndSave(
    text: string,
    inputType: InputType,
    target: SaveTarget,
  ): Promise<SavedSimplificationResponse> {
    const outcome = await this.simplifyText.executeWithHistory(text);
    const saved = await this.saveDocument.execute({
      ...target,
      inputType,
      outcome,
    });
    return { ...outcome.response, ...saved };
  }
}
