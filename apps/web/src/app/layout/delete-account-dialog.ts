import { afterNextRender, Component, ElementRef, inject, output, signal } from '@angular/core';
import { apiErrorMessage } from '../core/api-error';
import { AuthApi } from '../core/auth-api';

/** Exclusão de conta (RF-15): explica o que se perde e pede a senha. */
@Component({
  selector: 'app-delete-account-dialog',
  host: { '(keydown.escape)': 'cancel.emit()' },
  template: `
    <div class="modal-backdrop">
      <form
        class="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        (submit)="$event.preventDefault(); confirm()"
      >
        <h2 id="delete-title">Excluir conta</h2>
        <p>
          Isso apaga <strong>para sempre</strong> sua conta, todas as conversas, documentos e perguntas.
          Não dá para desfazer.
        </p>

        @if (error()) {
          <p class="form-alert" role="alert">{{ error() }}</p>
        }

        <div class="field">
          <label for="delete-password">Digite sua senha para confirmar</label>
          <input
            #passwordInput
            id="delete-password"
            type="password"
            autocomplete="current-password"
            (input)="password.set(passwordInput.value)"
          />
        </div>

        <div class="modal-actions">
          <button type="button" class="button secondary" (click)="cancel.emit()">Cancelar</button>
          <button type="submit" class="button danger" [disabled]="sending() || password() === ''">
            {{ sending() ? 'Excluindo...' : 'Excluir conta' }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class DeleteAccountDialog {
  private readonly auth = inject(AuthApi);

  readonly deleted = output<void>();
  readonly cancel = output<void>();

  protected readonly password = signal('');
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor(host: ElementRef<HTMLElement>) {
    afterNextRender(() => host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }

  protected async confirm(): Promise<void> {
    if (this.password() === '' || this.sending()) {
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    try {
      await this.auth.deleteAccount(this.password());
      this.deleted.emit();
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }
}
