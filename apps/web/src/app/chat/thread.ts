import { DocumentInputType, SimplificationMetrics, SimplificationResult } from '@simplify/shared';
import { ApiErrorInfo } from '../core/api-error';

/** Documento enviado, do jeito que aparece no balão da direita. */
export interface DocumentMessage {
  kind: 'document';
  inputType: DocumentInputType;
  /** Texto colado, ou texto extraído do arquivo (documentos reabertos). */
  text: string | null;
  /** Nome do arquivo; só se conhece no envio (a API não guarda o arquivo). */
  fileName: string | null;
}

/** O que a pessoa enviou: um documento ou uma pergunta. */
export type UserMessage = DocumentMessage | { kind: 'question'; text: string };

export interface SimplificationReply {
  kind: 'simplification';
  /** Nulo para quem não tem conta: nada é salvo. */
  documentId: string | null;
  result: SimplificationResult;
  metrics: SimplificationMetrics;
  aiDisclaimer: string;
  feedback: boolean | null;
}

export interface AnswerReply {
  kind: 'answer';
  answer: string;
  wasRefused: boolean;
  aiDisclaimer: string;
}

export type AssistantReply =
  | SimplificationReply
  | AnswerReply
  | { kind: 'loading' }
  | { kind: 'error'; error: ApiErrorInfo };

/** O que precisa ser reenviado se a pessoa clicar em "Tentar de novo". */
export type Outgoing =
  | { kind: 'text'; text: string }
  | { kind: 'file'; file: File }
  | { kind: 'question'; text: string };

/** Uma linha do fio: o balão da pessoa e a resposta logo abaixo. */
export interface ThreadEntry {
  key: number;
  createdAt: string;
  user: UserMessage;
  reply: AssistantReply;
  /** Guardado enquanto a resposta não chegou ou deu erro. */
  outgoing: Outgoing | null;
}

const INPUT_TYPE_BY_EXTENSION: Record<string, DocumentInputType> = {
  pdf: 'PDF',
  docx: 'DOCX',
  jpg: 'IMAGE',
  jpeg: 'IMAGE',
  png: 'IMAGE',
};

export function userMessageFor(outgoing: Outgoing): UserMessage {
  switch (outgoing.kind) {
    case 'text':
      return { kind: 'document', inputType: 'TEXT', text: outgoing.text, fileName: null };
    case 'file': {
      const extension = outgoing.file.name.split('.').pop()?.toLowerCase() ?? '';
      return {
        kind: 'document',
        inputType: INPUT_TYPE_BY_EXTENSION[extension] ?? 'PDF',
        text: null,
        fileName: outgoing.file.name,
      };
    }
    case 'question':
      return { kind: 'question', text: outgoing.text };
  }
}
