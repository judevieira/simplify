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

export type Conversation = Json<ConversationView>;
export type SavedDocument = Json<DocumentView>;
export type Clarification = Json<ClarificationView>;

/** Tudo o que fica guardado para quem tem conta: conversas, documentos, perguntas. */
@Injectable({ providedIn: 'root' })
export class HistoryApi {
  private readonly http = inject(HttpClient);

  conversations(): Promise<Conversation[]> {
    return firstValueFrom(this.http.get<Conversation[]>('/api/conversas'));
  }

  rename(conversationId: string, title: string): Promise<Conversation> {
    return firstValueFrom(
      this.http.patch<Conversation>(`/api/conversas/${conversationId}`, { title }),
    );
  }

  documents(conversationId: string): Promise<Json<DocumentSummary>[]> {
    return firstValueFrom(
      this.http.get<Json<DocumentSummary>[]>(`/api/conversas/${conversationId}/documentos`),
    );
  }

  document(documentId: string): Promise<SavedDocument> {
    return firstValueFrom(this.http.get<SavedDocument>(`/api/documentos/${documentId}`));
  }

  rate(documentId: string, isPositive: boolean): Promise<void> {
    return firstValueFrom(
      this.http.put<void>(`/api/documentos/${documentId}/feedback`, { isPositive }),
    );
  }

  questions(conversationId: string): Promise<Clarification[]> {
    return firstValueFrom(
      this.http.get<Clarification[]>(`/api/conversas/${conversationId}/perguntas`),
    );
  }

  ask(conversationId: string, question: string): Promise<Clarification> {
    return firstValueFrom(
      this.http.post<Clarification>(`/api/conversas/${conversationId}/perguntas`, { question }),
    );
  }
}
