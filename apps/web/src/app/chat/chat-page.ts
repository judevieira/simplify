import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DocumentInputType } from '@simplify/shared';
import { Router, RouterLink } from '@angular/router';
import { ApiErrorInfo, apiErrorMessage } from '../core/api-error';
import { ConversationStore } from '../core/conversation-store';
import { Session } from '../core/session';
import { TermsConsent } from '../core/terms-consent';
import { ChatStore } from './chat-store';
import { Composer, ComposerMode } from './composer';
import { SimplificationCard } from './simplification-card';
import { TermsDialog } from './terms-dialog';
import {
  AnswerReply,
  AssistantReply,
  DocumentMessage,
  SimplificationReply,
  UserMessage,
} from './thread';

const INPUT_TYPE_LABEL: Record<DocumentInputType, string> = {
  TEXT: 'Texto colado',
  PDF: 'Arquivo PDF',
  DOCX: 'Arquivo Word (DOCX)',
  IMAGE: 'Imagem',
};

/**
 * Tela principal. Em "/" é uma conversa nova; em "/c/:id", uma conversa salva.
 * O fio mistura traduções e perguntas, em ordem de horário.
 */
@Component({
  selector: 'app-chat-page',
  imports: [Composer, SimplificationCard, TermsDialog, RouterLink],
  templateUrl: './chat-page.html',
  styleUrl: './chat-page.css',
})
export class ChatPage {
  /** Id da conversa, vindo da URL "/c/:id". */
  readonly id = input<string>();

  protected readonly store = inject(ChatStore);
  protected readonly session = inject(Session);
  private readonly conversations = inject(ConversationStore);
  private readonly consent = inject(TermsConsent);
  private readonly router = inject(Router);
  private destroyed = false;

  /** A pessoa clicou em "Colar novo documento" dentro de uma conversa. */
  protected readonly documentMode = signal(false);
  protected readonly canAsk = computed(
    () => this.session.isLoggedIn() && this.store.hasSavedDocument(),
  );
  protected readonly mode = computed<ComposerMode>(() =>
    this.canAsk() && !this.documentMode() ? 'question' : 'document',
  );
  protected readonly isEmpty = computed(
    () =>
      this.store.entries().length === 0 &&
      !this.store.opening() &&
      this.store.openError() === null,
  );
  protected readonly title = computed(
    () => this.conversations.find(this.store.conversationId())?.title ?? null,
  );

  protected readonly termsOpen = signal(false);
  private pendingSend: (() => Promise<void>) | null = null;

  protected readonly renaming = signal(false);
  protected readonly renameError = signal<string | null>(null);

  private readonly thread = viewChild<ElementRef<HTMLElement>>('thread');
  /** Muda quando entra uma linha nova ou quando a última recebe resposta. */
  private readonly lastEntryState = computed(() => {
    const entries = this.store.entries();
    return `${entries.length}:${entries.at(-1)?.reply.kind ?? ''}`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));

    effect(() => {
      const id = this.id();
      untracked(() => (id === undefined ? this.store.reset() : void this.store.open(id)));
    });

    // Rola até o começo da última troca, para a resposta ser lida desde o início.
    afterRenderEffect(() => {
      this.lastEntryState();
      const entries = this.thread()?.nativeElement.querySelectorAll('.entry');
      entries?.item(entries.length - 1)?.scrollIntoView?.({ block: 'start' });
    });
  }

  protected inputTypeLabel(type: DocumentInputType): string {
    return INPUT_TYPE_LABEL[type];
  }

  protected asSimplification(reply: AssistantReply): SimplificationReply | null {
    return reply.kind === 'simplification' ? reply : null;
  }

  protected asAnswer(reply: AssistantReply): AnswerReply | null {
    return reply.kind === 'answer' ? reply : null;
  }

  protected asError(reply: AssistantReply): ApiErrorInfo | null {
    return reply.kind === 'error' ? reply.error : null;
  }

  protected asDocument(user: UserMessage): DocumentMessage | null {
    return user.kind === 'document' ? user : null;
  }

  protected onSendText(text: string): void {
    if (this.mode() === 'question') {
      this.withTerms(() => this.store.ask(text));
    } else {
      this.withTerms(() => this.sendDocument(() => this.store.sendText(text)));
    }
  }

  protected onSendFile(file: File): void {
    this.withTerms(() => this.sendDocument(() => this.store.sendFile(file)));
  }

  protected async retry(key: number): Promise<void> {
    await this.store.retry(key);
    this.followNewConversation();
  }

  protected acceptTerms(): void {
    this.consent.accept();
    this.termsOpen.set(false);
    const send = this.pendingSend;
    this.pendingSend = null;
    void send?.();
  }

  protected cancelTerms(): void {
    this.termsOpen.set(false);
    this.pendingSend = null;
  }

  protected async saveTitle(value: string): Promise<void> {
    const id = this.store.conversationId();
    const title = value.trim();
    if (id === null || title === '' || title === this.title()) {
      this.renaming.set(false);
      return;
    }
    try {
      await this.conversations.rename(id, title);
      this.renaming.set(false);
      this.renameError.set(null);
    } catch (error) {
      this.renameError.set(apiErrorMessage(error));
    }
  }

  /** Sem conta e sem aceite, mostra os termos antes de enviar (RF-12). */
  private withTerms(send: () => Promise<void>): void {
    if (this.consent.accepted()) {
      void send();
      return;
    }
    this.pendingSend = send;
    this.termsOpen.set(true);
  }

  private async sendDocument(send: () => Promise<void>): Promise<void> {
    this.documentMode.set(false);
    await send();
    this.followNewConversation();
  }

  /** A primeira tradução de quem tem conta cria a conversa: a URL passa a ser dela. */
  private followNewConversation(): void {
    const id = this.store.conversationId();
    if (!this.destroyed && id !== null && this.id() !== id) {
      void this.router.navigate(['/c', id]);
    }
  }
}
