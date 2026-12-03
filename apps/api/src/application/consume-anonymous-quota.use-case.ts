import { Injectable } from '@nestjs/common';
import { AnonymousQuota } from '../domain/quota/anonymous-quota';
import { AnonymousUsageRepository } from '../domain/quota/anonymous-usage.repository';
import { DailyLimitReachedError } from '../domain/quota/daily-limit-reached.error';
import { IpHasher } from '../domain/quota/ip-hasher';

@Injectable()
export class ConsumeAnonymousQuotaUseCase {
  constructor(
    private readonly usage: AnonymousUsageRepository,
    private readonly ipHasher: IpHasher,
  ) {}

  async execute(ip: string, now = new Date()): Promise<void> {
    const count = await this.usage.increment(
      this.ipHasher.hash(ip),
      AnonymousQuota.dayOf(now),
    );
    if (count > AnonymousQuota.DAILY_LIMIT) {
      throw new DailyLimitReachedError();
    }
  }
}
