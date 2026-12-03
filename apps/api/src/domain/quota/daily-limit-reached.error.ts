import { AnonymousQuota } from './anonymous-quota';

export class DailyLimitReachedError extends Error {
  constructor() {
    super(
      `Você atingiu o limite de ${AnonymousQuota.DAILY_LIMIT} simplificações por dia sem conta. Crie uma conta gratuita ou faça login para continuar.`,
    );
    this.name = 'DailyLimitReachedError';
  }
}
