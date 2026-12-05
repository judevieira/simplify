import { SimplificationMetrics, SimplificationResult } from './simplification';

/** Como o documento chegou: texto colado ou tipo de arquivo. */
export type DocumentInputType = 'TEXT' | 'PDF' | 'DOCX' | 'IMAGE';

/** Uma conversa (pasta) do usuário. */
export interface ConversationView {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Item da lista de documentos de uma conversa. */
export interface DocumentSummary {
  id: string;
  title: string;
  inputType: DocumentInputType;
  createdAt: Date;
}

/** Documento salvo, com os dados pessoais já restaurados. */
export interface DocumentView {
  id: string;
  conversationId: string;
  title: string;
  inputType: DocumentInputType;
  createdAt: Date;
  sourceText: string;
  result: SimplificationResult;
  metrics: SimplificationMetrics;
  aiDisclaimer: string;
  feedback: boolean | null;
}

/** Uma troca do chat da conversa, com os dados reais. */
export interface ClarificationView {
  id: string;
  question: string;
  answer: string;
  wasRefused: boolean;
  createdAt: Date;
  aiDisclaimer: string;
}

/**
 * Como um tipo chega ao navegador: no JSON, datas viram texto (ISO 8601).
 * Ex.: Json<ConversationView>['createdAt'] é string.
 */
export type Json<T> = T extends Date
  ? string
  : T extends (infer Item)[]
    ? Json<Item>[]
    : T extends object
      ? { [Key in keyof T]: Json<T[Key]> }
      : T;
