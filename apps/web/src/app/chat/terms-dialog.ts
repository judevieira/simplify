import { afterNextRender, Component, ElementRef, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Aparece no primeiro envio de quem não tem conta (RF-12, cenário 2). */
@Component({
  selector: 'app-terms-dialog',
  imports: [RouterLink],
  host: { '(keydown.escape)': 'cancel.emit()' },
  template: `
    <div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="terms-title">
        <h2 id="terms-title">Antes de começar</h2>
        <ul>
          <li>O Simplify explica o documento, mas <strong>não dá conselho jurídico</strong>.</li>
          <li>A explicação é feita por inteligência artificial e <strong>pode ter erros</strong>. Confira o original.</li>
          <li>CPF, RG, telefone e outros números são escondidos antes de ir para a IA. Nomes e endereços, não.</li>
          <li>Sem conta, nada fica salvo no seu nome, e o limite é de 2 documentos por dia.</li>
        </ul>
        <p><a routerLink="/termos" target="_blank">Ler os Termos de Uso completos</a></p>

        <label class="check">
          <input #checkbox type="checkbox" [checked]="checked()" (change)="checked.set(checkbox.checked)" />
          <span>Li e aceito os Termos de Uso.</span>
        </label>

        <div class="modal-actions">
          <button type="button" class="button secondary" (click)="cancel.emit()">Cancelar</button>
          <button type="button" class="button primary" [disabled]="!checked()" (click)="accept.emit()">
            Aceitar e enviar
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .check {
      display: flex;
      align-items: flex-start;
      gap: 0.6rem;
    }
    .check input {
      width: 20px;
      height: 20px;
      margin-top: 0.15rem;
      accent-color: var(--accent);
    }
    a {
      color: var(--accent);
      font-weight: 600;
    }
  `,
})
export class TermsDialog {
  readonly accept = output<void>();
  readonly cancel = output<void>();
  protected readonly checked = signal(false);

  constructor(host: ElementRef<HTMLElement>) {
    // Leva o foco para dentro da janela, para quem navega pelo teclado.
    afterNextRender(() => host.nativeElement.querySelector<HTMLInputElement>('input')?.focus());
  }
}
