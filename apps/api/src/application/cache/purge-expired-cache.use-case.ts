import { Injectable } from '@nestjs/common';
import { TranslationCacheRepository } from '../../domain/cache/translation-cache.repository';

/**
 * Apaga do cache as traduções com mais de 90 dias (RN-04). A busca já ignora
 * entradas vencidas; a limpeza só evita que elas fiquem ocupando o banco.
 */
@Injectable()
export class PurgeExpiredCacheUseCase {
  constructor(private readonly cache: TranslationCacheRepository) {}

  execute(now: Date = new Date()): Promise<number> {
    return this.cache.deleteExpired(now);
  }
}
