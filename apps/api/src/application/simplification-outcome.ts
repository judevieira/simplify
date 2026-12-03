import { SimplificationResponse, SimplificationResult } from '@simplify/shared';

export interface HistoryDetails {
  anonymizedSourceText: string;
  anonymizedResult: SimplificationResult;
  replacements: Record<string, string>;
  wasCacheHit: boolean;
  processingTimeMs: number | null;
}

export interface SimplificationOutcome {
  response: SimplificationResponse;
  history: HistoryDetails;
}
