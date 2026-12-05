import { Injectable } from '@nestjs/common';
import {
  ClarificationContext,
  ContextDocument,
  ContextExchange,
} from '../../domain/ai/clarification-context';
import { Anonymizer } from '../../domain/anonymization/anonymizer';
import { PersonalDataRestorer } from '../../domain/anonymization/personal-data-restorer';
import { ClarificationHistory } from '../../domain/clarification/clarification-history';
import { ClarificationQueryRepository } from '../../domain/clarification/clarification-query.repository';
import { SavedDocumentRepository } from '../../domain/document/saved-document.repository';
import { DataEncryptor } from '../../domain/security/data-encryptor';

export interface PreparedClarification {
  /** O que vai para a IA, com um único mapa de marcadores. */
  context: ClarificationContext;
  /** Guarda esse mapa: serve para restaurar a resposta da IA. */
  anonymizer: Anonymizer;
}

@Injectable()
export class ClarificationContextBuilder {
  constructor(
    private readonly documents: SavedDocumentRepository,
    private readonly queries: ClarificationQueryRepository,
    private readonly encryptor: DataEncryptor,
  ) {}

  async build(
    conversationId: string,
    question: string,
  ): Promise<PreparedClarification> {
    const savedDocuments =
      await this.documents.findAllByConversation(conversationId);
    const savedHistory = await this.queries.listRecent(
      conversationId,
      ClarificationHistory.CONTEXT_LIMIT,
    );

    const anonymizer = new Anonymizer();

    const documents: ContextDocument[] = savedDocuments.map((document) => {
      const restorer = this.restorerFor(document.anonymizationMap);
      const originalText = restorer.restoreText(document.anonymizedSourceText);
      return {
        title: document.title,
        text: anonymizer.anonymize(originalText),
      };
    });

    const history: ContextExchange[] = savedHistory.map((exchange) => {
      const restorer = this.restorerFor(exchange.anonymizationMap);
      return {
        question: anonymizer.anonymize(restorer.restoreText(exchange.question)),
        answer: anonymizer.anonymize(restorer.restoreText(exchange.answer)),
      };
    });

    const context: ClarificationContext = {
      documents,
      history,
      question: anonymizer.anonymize(question),
    };
    return { context, anonymizer };
  }

  private restorerFor(encryptedMap: string): PersonalDataRestorer {
    const replacements = JSON.parse(
      this.encryptor.decrypt(encryptedMap),
    ) as Record<string, string>;
    return new PersonalDataRestorer(replacements);
  }
}
