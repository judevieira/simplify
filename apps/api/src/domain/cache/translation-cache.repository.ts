import { SimplificationResult } from '@simplify/shared';

export const CACHE_TTL_DAYS = 90;

export abstract class TranslationCacheRepository {
  abstract findValidByHash(
    contentHash: string,
  ): Promise<SimplificationResult | null>;

  abstract save(
    contentHash: string,
    anonymizedSourceText: string,
    result: SimplificationResult,
  ): Promise<void>;
}
