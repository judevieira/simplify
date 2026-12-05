import { Component } from '@angular/core';

/**
 * Termos de Uso (RF-12, RN-13). Texto em linguagem simples, montado a partir
 * das regras de negócio: RN-06 (sem orientação jurídica), RN-07 (anônimo),
 * RN-04 (cache), RN-10 (anonimização) e RF-15 (exclusão da conta).
 */
@Component({
  selector: 'app-terms-page',
  templateUrl: './terms-page.html',
  styles: `
    .auth-card {
      max-width: 680px;
    }
    h2 {
      margin: 1.75rem 0 0.5rem;
      font-size: 1.1rem;
    }
    p,
    li {
      margin: 0 0 0.5rem;
    }
  `,
})
export class TermsPage {}
