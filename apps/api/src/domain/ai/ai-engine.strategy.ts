import { SimplificationResult } from '@simplify/shared';

export abstract class AIEngineStrategy {
  abstract simplify(anonymizedText: string): Promise<SimplificationResult>;
}
