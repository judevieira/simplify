import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { SavedSimplificationResponse, SimplificationResponse } from '@simplify/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from './api-url';

/** Sem login, a API só traduz; com login, também salva e devolve os ids. */
export type SimplifyResponse = SimplificationResponse | SavedSimplificationResponse;

/** Envio de documentos para tradução (RF-02, RF-03). */
@Injectable({ providedIn: 'root' })
export class SimplifyApi {
  private readonly http = inject(HttpClient);

  text(text: string, conversationId: string | null): Promise<SimplifyResponse> {
    const body = conversationId === null ? { text } : { text, conversationId };
    return firstValueFrom(this.http.post<SimplifyResponse>(apiUrl('/simplificacoes'), body));
  }

  file(file: File, conversationId: string | null): Promise<SimplifyResponse> {
    const form = new FormData();
    form.append('file', file);
    if (conversationId !== null) {
      form.append('conversationId', conversationId);
    }
    return firstValueFrom(this.http.post<SimplifyResponse>(apiUrl('/simplificacoes/arquivo'), form));
  }
}

export function isSaved(response: SimplifyResponse): response is SavedSimplificationResponse {
  return 'documentId' in response;
}
