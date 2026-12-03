import { SimplificationResult } from '@simplify/shared';

export type InputType = 'TEXT' | 'PDF' | 'DOCX' | 'IMAGE';

export interface NewSavedDocument {
  conversationId: string;
  title: string;
  inputType: InputType;
  translationPayload: SimplificationResult;
  anonymizationMap: string;
  anonymizedSourceText: string;
  wasCacheHit: boolean;
  processingTimeMs: number | null;
  originalChars: number;
  simplifiedChars: number;
  readabilityScore: number | null;
}

export interface SavedDocument extends NewSavedDocument {
  id: string;
  createdAt: Date;
}

export type SavedDocumentSummary = Pick<
  SavedDocument,
  'id' | 'title' | 'inputType' | 'createdAt'
>;
