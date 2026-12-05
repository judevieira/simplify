/**
 * O que a IA devolve para uma pergunta de esclarecimento (RF-17).
 * Diferente da simplificação, não segue as quatro seções da RN-03.
 */
export interface ClarificationResult {
  /** Resposta didática, ou o texto da recusa com encaminhamento. */
  answer: string;
  /** true quando a pergunta pedia análise do caso concreto (RN-06). */
  wasRefused: boolean;
}
