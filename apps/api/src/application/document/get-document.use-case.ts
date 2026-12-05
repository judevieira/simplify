import { Injectable } from '@nestjs/common';
import { AI_DISCLAIMER, DocumentView } from '@simplify/shared';
import { PersonalDataRestorer } from '../../domain/anonymization/personal-data-restorer';
import { DocumentNotFoundError } from '../../domain/document/document-not-found.error';
import { FeedbackRepository } from '../../domain/document/feedback.repository';
import { SavedDocumentRepository } from '../../domain/document/saved-document.repository';
import { ReadabilityIndex } from '../../domain/readability/readability-index';
import { DataEncryptor } from '../../domain/security/data-encryptor';

export type { DocumentView };

@Injectable()
export class GetDocumentUseCase {
  constructor(
    private readonly documents: SavedDocumentRepository,
    private readonly feedbacks: FeedbackRepository,
    private readonly encryptor: DataEncryptor,
  ) {}

  async execute(userId: string, documentId: string): Promise<DocumentView> {
    const document = await this.documents.findByIdForUser(documentId, userId);
    if (document === null) {
      throw new DocumentNotFoundError();
    }

    const replacements = JSON.parse(
      this.encryptor.decrypt(document.anonymizationMap),
    ) as Record<string, string>;
    const restorer = new PersonalDataRestorer(replacements);
    const sourceText = restorer.restoreText(document.anonymizedSourceText);

    return {
      id: document.id,
      conversationId: document.conversationId,
      title: document.title,
      inputType: document.inputType,
      createdAt: document.createdAt,
      sourceText,
      result: restorer.restoreResult(document.translationPayload),
      metrics: {
        originalChars: document.originalChars,
        simplifiedChars: document.simplifiedChars,
        originalReadability: ReadabilityIndex.compute(sourceText),
        simplifiedReadability: document.readabilityScore,
      },
      aiDisclaimer: AI_DISCLAIMER,
      feedback: await this.feedbacks.findByDocument(document.id),
    };
  }
}
