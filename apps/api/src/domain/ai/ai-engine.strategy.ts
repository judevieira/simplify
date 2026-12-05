import { ClarificationResult, SimplificationResult } from '@simplify/shared';
import { ClarificationContext } from './clarification-context';

export abstract class AIEngineStrategy {
  abstract simplify(anonymizedText: string): Promise<SimplificationResult>;
  abstract clarify(context: ClarificationContext): Promise<ClarificationResult>;
}
