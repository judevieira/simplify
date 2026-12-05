import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PurgeExpiredCacheUseCase } from '../../application/cache/purge-expired-cache.use-case';

/**
 * Roda todo dia às 3h (horário de Brasília), quando quase ninguém usa o sistema,
 * e também quando a API sobe: em hospedagem gratuita o servidor "dorme" quando
 * fica parado, e o horário agendado pode passar sem ele acordado.
 */
@Injectable()
export class CacheCleanupJob implements OnApplicationBootstrap {
  private readonly logger = new Logger(CacheCleanupJob.name);

  constructor(private readonly purge: PurgeExpiredCacheUseCase) {}

  onApplicationBootstrap(): void {
    // Sem await: a API não espera a limpeza para começar a atender.
    void this.run();
  }

  @Cron('0 3 * * *', { name: 'cache-cleanup', timeZone: 'America/Sao_Paulo' })
  async run(): Promise<void> {
    try {
      const removed = await this.purge.execute();
      this.logger.log(`Cache: ${removed} tradução(ões) vencida(s) apagada(s).`);
    } catch (error) {
      // Uma falha na limpeza não pode derrubar a API; tenta de novo amanhã.
      this.logger.error(
        `Falha ao limpar o cache: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
