export abstract class FeedbackRepository {
  abstract save(documentId: string, isPositive: boolean): Promise<void>;
  abstract findByDocument(documentId: string): Promise<boolean | null>;
}
