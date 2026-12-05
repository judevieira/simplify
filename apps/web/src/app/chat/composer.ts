import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { checkFile, FILE_ACCEPT } from '../core/file-rules';

export type ComposerMode = 'document' | 'question';

/**
 * Caixa de envio. No modo "document", o texto é um documento para traduzir;
 * no modo "question", é uma pergunta sobre os documentos da conversa.
 * O 📎 sempre envia um documento.
 */
@Component({
  selector: 'app-composer',
  templateUrl: './composer.html',
  styleUrl: './composer.css',
})
export class Composer {
  readonly mode = input<ComposerMode>('document');
  /** Mostra o botão que troca entre pergunta e documento novo. */
  readonly canSwitchMode = input(false);
  readonly busy = input(false);

  readonly sendText = output<string>();
  readonly sendFile = output<File>();
  readonly toggleMode = output<void>();

  protected readonly text = signal('');
  protected readonly fileError = signal<string | null>(null);
  protected readonly accept = FILE_ACCEPT;

  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLTextAreaElement).value);
  }

  /** Na pergunta, Enter envia (Shift+Enter quebra a linha). No documento, Enter quebra a linha. */
  protected onKeydown(event: KeyboardEvent): void {
    if (this.mode() === 'question' && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.submit();
    }
  }

  protected submit(): void {
    const text = this.text().trim();
    if (text === '' || this.busy()) {
      return;
    }
    this.fileError.set(null);
    this.sendText.emit(text);
    this.text.set('');
  }

  protected chooseFile(): void {
    this.fileInput().nativeElement.click();
  }

  protected onFileChosen(event: Event): void {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (file === undefined || this.busy()) {
      return;
    }
    const problem = checkFile(file);
    this.fileError.set(problem);
    if (problem === null) {
      this.sendFile.emit(file);
    }
  }
}
