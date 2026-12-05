import { computed, inject, Injectable, signal } from '@angular/core';
import { Session } from './session';

const STORAGE_KEY = 'simplify.termsAcceptedAt';

/**
 * Aceite dos Termos de Uso (RF-12, RN-13). Quem tem conta aceitou no cadastro.
 * Quem usa sem conta aceita no primeiro envio; o aceite fica só neste navegador,
 * porque sessões anônimas não guardam nada no servidor (RN-07).
 */
@Injectable({ providedIn: 'root' })
export class TermsConsent {
  private readonly session = inject(Session);
  private readonly anonymousAcceptedAt = signal<string | null>(localStorage.getItem(STORAGE_KEY));

  readonly accepted = computed(
    () => this.session.isLoggedIn() || this.anonymousAcceptedAt() !== null,
  );

  accept(): void {
    const now = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, now);
    this.anonymousAcceptedAt.set(now);
  }
}
