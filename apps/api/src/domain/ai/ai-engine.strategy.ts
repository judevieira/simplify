import { ClarificationResult } from '@simplify/shared';
import { ClarificationContext } from './clarification-context';
import { EngineSimplification } from './engine-simplification';

export abstract class AIEngineStrategy {
  abstract simplify(anonymizedText: string): Promise<EngineSimplification>;
  abstract clarify(context: ClarificationContext): Promise<ClarificationResult>;
}
