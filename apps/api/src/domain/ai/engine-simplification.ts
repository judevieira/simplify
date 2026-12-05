import { SimplificationResult } from '@simplify/shared';

/** O que o motor de IA devolve para uma tradução. */
export interface EngineSimplification {
  result: SimplificationResult;
  /**
   * true quando quem respondeu foi o modelo reserva, de qualidade menor
   * (usado quando o principal falha). Essa resposta não vai para o cache,
   * para um erro dela não se repetir por 90 dias a quem mandar o mesmo texto.
   */
  fromFallback: boolean;
}
