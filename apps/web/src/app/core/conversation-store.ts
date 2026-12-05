import { effect, inject, Injectable, signal } from '@angular/core';
import { Conversation, HistoryApi } from './history-api';
import { Session } from './session';

/**
 * Lista de conversas do menu lateral. Carrega sozinha quando alguém entra e
 * se esvazia quando sai. As telas avisam (refresh) quando algo muda.
 */
@Injectable({ providedIn: 'root' })
export class ConversationStore {
  private readonly api = inject(HistoryApi);
  private readonly session = inject(Session);

  readonly conversations = signal<Conversation[]>([]);
  readonly loadFailed = signal(false);

  constructor() {
    effect(() => {
      if (this.session.isLoggedIn()) {
        void this.refresh();
      } else {
        this.conversations.set([]);
      }
    });
  }

  async refresh(): Promise<void> {
    try {
      const list = await this.api.conversations();
      this.conversations.set(
        [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      );
      this.loadFailed.set(false);
    } catch {
      this.loadFailed.set(true);
    }
  }

  find(conversationId: string | null): Conversation | undefined {
    return this.conversations().find((conversation) => conversation.id === conversationId);
  }

  async rename(conversationId: string, title: string): Promise<void> {
    const renamed = await this.api.rename(conversationId, title);
    this.conversations.update((list) =>
      list.map((conversation) => (conversation.id === renamed.id ? renamed : conversation)),
    );
  }
}
