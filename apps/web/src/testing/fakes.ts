import { HttpErrorResponse } from '@angular/common/http';
import { AI_DISCLAIMER, DocumentSummary, Json, SimplificationResponse } from '@simplify/shared';
import { Clarification, Conversation, SavedDocument } from '../app/core/history-api';
import { SimplifyResponse } from '../app/core/simplify-api';

export function apiError(status: number, code: string, message: string): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: { statusCode: status, error: code, message } });
}

export function simplification(translation = 'O contrato diz que você paga até o dia 5.'): SimplificationResponse {
  return {
    result: {
      isJuridico: true,
      citizenTranslation: translation,
      executiveSummary: 'Contrato de aluguel.',
      actionsAndDeadlines: [{ description: 'Pagar o aluguel', deadline: 'dia 5' }],
      glossary: [{ term: 'Locatário', definition: 'Quem aluga.' }],
    },
    metrics: {
      originalChars: 2900,
      simplifiedChars: 1200,
      originalReadability: 31.4,
      simplifiedReadability: 58.6,
    },
    aiDisclaimer: AI_DISCLAIMER,
  };
}

export function savedDocument(id: string, conversationId: string, createdAt: string): SavedDocument {
  return {
    ...simplification(`Tradução de ${id}`),
    id,
    conversationId,
    title: 'Contrato',
    inputType: 'TEXT',
    createdAt,
    sourceText: `Texto de ${id}`,
    feedback: null,
  };
}

export function clarification(question: string, createdAt: string, wasRefused = false): Clarification {
  return {
    id: `q-${question}`,
    question,
    answer: `Resposta para: ${question}`,
    wasRefused,
    createdAt,
    aiDisclaimer: AI_DISCLAIMER,
  };
}

/** Resposta pendente que o teste resolve quando quiser. */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** SimplifyApi falsa: registra os envios e responde o que o teste mandar. */
export class FakeSimplifyApi {
  sent: { kind: 'text' | 'file'; content: string; conversationId: string | null }[] = [];
  next: () => Promise<SimplifyResponse> = async () => simplification();

  text(text: string, conversationId: string | null): Promise<SimplifyResponse> {
    this.sent.push({ kind: 'text', content: text, conversationId });
    return this.next();
  }

  file(file: File, conversationId: string | null): Promise<SimplifyResponse> {
    this.sent.push({ kind: 'file', content: file.name, conversationId });
    return this.next();
  }
}

/** HistoryApi falsa, com dados em memória. */
export class FakeHistoryApi {
  conversationList: Conversation[] = [];
  documentsById = new Map<string, SavedDocument>();
  questionsByConversation = new Map<string, Clarification[]>();
  asked: { conversationId: string; question: string }[] = [];
  rated: { documentId: string; isPositive: boolean }[] = [];
  nextAnswer: () => Promise<Clarification> = async () =>
    clarification('pergunta', new Date().toISOString());
  rateFails = false;
  openFails: HttpErrorResponse | null = null;

  async conversations(): Promise<Conversation[]> {
    return this.conversationList;
  }

  deleted: string[] = [];

  async deleteConversation(conversationId: string): Promise<void> {
    this.deleted.push(conversationId);
    this.conversationList = this.conversationList.filter((item) => item.id !== conversationId);
  }

  async rename(conversationId: string, title: string): Promise<Conversation> {
    const found = this.conversationList.find((item) => item.id === conversationId)!;
    return { ...found, title };
  }

  async documents(conversationId: string): Promise<Json<DocumentSummary>[]> {
    if (this.openFails !== null) {
      throw this.openFails;
    }
    return [...this.documentsById.values()]
      .filter((document) => document.conversationId === conversationId)
      .map(({ id, title, inputType, createdAt }) => ({ id, title, inputType, createdAt }));
  }

  async document(documentId: string): Promise<SavedDocument> {
    return this.documentsById.get(documentId)!;
  }

  async questions(conversationId: string): Promise<Clarification[]> {
    return this.questionsByConversation.get(conversationId) ?? [];
  }

  async ask(conversationId: string, question: string): Promise<Clarification> {
    this.asked.push({ conversationId, question });
    return this.nextAnswer();
  }

  async rate(documentId: string, isPositive: boolean): Promise<void> {
    if (this.rateFails) {
      throw apiError(500, 'X', 'falhou');
    }
    this.rated.push({ documentId, isPositive });
  }
}
