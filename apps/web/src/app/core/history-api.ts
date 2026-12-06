import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  ClarificationView,
  ConversationView,
  DocumentSummary,
  DocumentView,
  Json,
} from '@simplify/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from './api-url';

export type Conversation = Json<ConversationView>;
export type SavedDocument = Json<DocumentView>;
export type Clarification = Json<ClarificationView>;

/** Tudo o que fica guardado para quem tem conta: conversas, documentos, perguntas. */
@Injectable({ providedIn: 'root' })
export class HistoryApi {
  private readonly http = inject(HttpClient);

  conversations(): Promise<Conversation[]> {
    return firstValueFrom(this.http.get<Conversation[]>(apiUrl('/conversas')));
  }

  rename(conversationId: string, title: string): Promise<Conversation> {
    return firstValueFrom(
      this.http.patch<Conversation>(apiUrl(`/conversas/${conversationId}`), { title }),
    );
  }

  /** Apaga a conversa com os documentos e as perguntas dela. Definitivo. */
  async deleteConversation(conversationId: string): Promise<void> {
    await firstValueFrom(this.http.delete(apiUrl(`/conversas/${conversationId}`)));
  }

  documents(conversationId: string): Promise<Json<DocumentSummary>[]> {
    return firstValueFrom(
      this.http.get<Json<DocumentSummary>[]>(apiUrl(`/conversas/${conversationId}/documentos`)),
    );
  }

  document(documentId: string): Promise<SavedDocument> {
    return firstValueFrom(this.http.get<SavedDocument>(apiUrl(`/documentos/${documentId}`)));
  }

  rate(documentId: string, isPositive: boolean): Promise<void> {
    return firstValueFrom(
      this.http.put<void>(apiUrl(`/documentos/${documentId}/feedback`), { isPositive }),
    );
  }

  questions(conversationId: string): Promise<Clarification[]> {
    return firstValueFrom(
      this.http.get<Clarification[]>(apiUrl(`/conversas/${conversationId}/perguntas`)),
    );
  }

  ask(conversationId: string, question: string): Promise<Clarification> {
    return firstValueFrom(
      this.http.post<Clarification>(apiUrl(`/conversas/${conversationId}/perguntas`), { question }),
    );
  }
}
