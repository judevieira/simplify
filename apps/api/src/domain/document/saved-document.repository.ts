import {
  NewSavedDocument,
  SavedDocument,
  SavedDocumentSummary,
} from './saved-document';

export abstract class SavedDocumentRepository {
  abstract create(document: NewSavedDocument): Promise<SavedDocument>;
  abstract listByConversation(
    conversationId: string,
  ): Promise<SavedDocumentSummary[]>;
  abstract findByIdForUser(
    id: string,
    userId: string,
  ): Promise<SavedDocument | null>;
}
