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

  /** Apaga as entradas vencidas até `now` e devolve quantas foram apagadas. */
  abstract deleteExpired(now: Date): Promise<number>;
}
