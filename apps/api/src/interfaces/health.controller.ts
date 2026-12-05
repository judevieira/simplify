import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DatabaseProbe } from '../domain/health/database-probe';

/**
 * GET /saude: usado pela hospedagem (Render) para saber se a API está de pé.
 * Responde 200 se o banco responde, 503 se não. Não chama a IA, para não gastar cota.
 */
@Controller('saude')
export class HealthController {
  constructor(private readonly database: DatabaseProbe) {}

  @Get()
  async check(): Promise<{ status: 'ok' }> {
    if (!(await this.database.isReachable())) {
      throw new ServiceUnavailableException('Banco de dados indisponível.');
    }
    return { status: 'ok' };
  }
}
