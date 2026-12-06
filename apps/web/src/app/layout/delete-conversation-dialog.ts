import { afterNextRender, Component, ElementRef, inject, input, output, signal } from '@angular/core';
import { apiErrorMessage } from '../core/api-error';
import { ConversationStore } from '../core/conversation-store';
import { Conversation } from '../core/history-api';

/** Confirma antes de apagar uma conversa, porque não dá para desfazer. */
@Component({
  selector: 'app-delete-conversation-dialog',
  host: { '(keydown.escape)': 'cancel.emit()' },
  template: `
    <div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="delete-conversation-title">
        <h2 id="delete-conversation-title">Apagar conversa?</h2>
        <p>
          A conversa <strong>“{{ conversation().title }}”</strong> será apagada para sempre, com os documentos e as
          perguntas dela. As outras conversas continuam guardadas.
        </p>

        @if (error()) {
          <p class="form-alert" role="alert">{{ error() }}</p>
        }

        <div class="modal-actions">
          <button type="button" class="button secondary" (click)="cancel.emit()">Cancelar</button>
          <button type="button" class="button danger" [disabled]="deleting()" (click)="confirm()">
            {{ deleting() ? 'Apagando...' : 'Apagar' }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class DeleteConversationDialog {
  private readonly conversations = inject(ConversationStore);

  readonly conversation = input.required<Conversation>();
  readonly deleted = output<string>();
  readonly cancel = output<void>();

  protected readonly deleting = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor(host: ElementRef<HTMLElement>) {
    // Foco em "Cancelar": apertar Enter sem querer não apaga nada.
    afterNextRender(() => host.nativeElement.querySelector<HTMLButtonElement>('button')?.focus());
  }

  protected async confirm(): Promise<void> {
    this.deleting.set(true);
    this.error.set(null);
    try {
      await this.conversations.remove(this.conversation().id);
      this.deleted.emit(this.conversation().id);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.deleting.set(false);
    }
  }
}
