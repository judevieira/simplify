import { SimplificationResult } from '@simplify/shared';
import { TranslationCacheRepository } from '../../domain/cache/translation-cache.repository';
import { CacheCleanupJob } from '../../infrastructure/cache/cache-cleanup.job';
import { PurgeExpiredCacheUseCase } from './purge-expired-cache.use-case';

/** Cache em memória que guarda só a data de validade de cada entrada. */
class ExpiringCache extends TranslationCacheRepository {
  readonly expiresAt = new Map<string, Date>();
  failOnDelete = false;

  findValidByHash(): Promise<SimplificationResult | null> {
    return Promise.resolve(null);
  }

  save(): Promise<void> {
    return Promise.resolve();
  }

  deleteExpired(now: Date): Promise<number> {
    if (this.failOnDelete) {
      return Promise.reject(new Error('banco fora do ar'));
    }
    let removed = 0;
    for (const [hash, expiresAt] of this.expiresAt) {
      if (expiresAt <= now) {
        this.expiresAt.delete(hash);
        removed++;
      }
    }
    return Promise.resolve(removed);
  }
}

describe('limpeza do cache vencido', () => {
  const now = new Date('2026-12-05T06:00:00Z');
  let cache: ExpiringCache;

  beforeEach(() => {
    cache = new ExpiringCache();
    cache.expiresAt.set('vencida-ontem', new Date('2026-12-04T06:00:00Z'));
    cache.expiresAt.set('vence-agora', now);
    cache.expiresAt.set('vale-ate-amanha', new Date('2026-12-06T06:00:00Z'));
  });

  it('apaga as entradas vencidas e mantém as válidas', async () => {
    const removed = await new PurgeExpiredCacheUseCase(cache).execute(now);

    expect(removed).toBe(2);
    expect([...cache.expiresAt.keys()]).toEqual(['vale-ate-amanha']);
  });

  it('o job agendado não derruba a API se o banco falhar', async () => {
    cache.failOnDelete = true;
    const job = new CacheCleanupJob(new PurgeExpiredCacheUseCase(cache));
    const logError = jest
      .spyOn(job['logger'], 'error')
      .mockImplementation(() => undefined);

    await expect(job.run()).resolves.toBeUndefined();
    expect(logError).toHaveBeenCalledWith(
      expect.stringContaining('banco fora do ar'),
    );
  });
});
