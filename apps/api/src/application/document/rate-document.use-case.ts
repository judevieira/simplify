import { Injectable } from '@nestjs/common';
import { DocumentNotFoundError } from '../../domain/document/document-not-found.error';
import { FeedbackRepository } from '../../domain/document/feedback.repository';
import { SavedDocumentRepository } from '../../domain/document/saved-document.repository';

export interface FeedbackView {
  documentId: string;
  isPositive: boolean;
}

@Injectable()
export class RateDocumentUseCase {
  constructor(
    private readonly documents: SavedDocumentRepository,
    private readonly feedbacks: FeedbackRepository,
  ) {}

  async execute(
    userId: string,
    documentId: string,
    isPositive: boolean,
  ): Promise<FeedbackView> {
    const document = await this.documents.findByIdForUser(documentId, userId);
    if (document === null) {
      throw new DocumentNotFoundError();
    }
    await this.feedbacks.save(documentId, isPositive);
    return { documentId, isPositive };
  }
}
