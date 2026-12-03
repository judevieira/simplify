import { AnonymousQuota } from '../domain/quota/anonymous-quota';
import { DailyLimitReachedError } from '../domain/quota/daily-limit-reached.error';
import { FakeIpHasher, InMemoryAnonymousUsage } from '../testing/fakes';
import { ConsumeAnonymousQuotaUseCase } from './consume-anonymous-quota.use-case';

describe('cota diária anônima', () => {
  let usage: InMemoryAnonymousUsage;
  let useCase: ConsumeAnonymousQuotaUseCase;
  const MORNING = new Date('2026-12-02T12:00:00Z');

  beforeEach(() => {
    usage = new InMemoryAnonymousUsage();
    useCase = new ConsumeAnonymousQuotaUseCase(usage, new FakeIpHasher());
  });

  it('libera 2 simplificações e bloqueia a 3ª no mesmo dia', async () => {
    await useCase.execute('1.2.3.4', MORNING);
    await useCase.execute('1.2.3.4', MORNING);

    await expect(useCase.execute('1.2.3.4', MORNING)).rejects.toThrow(
      DailyLimitReachedError,
    );
  });

  it('cada IP tem a sua própria cota', async () => {
    await useCase.execute('1.2.3.4', MORNING);
    await useCase.execute('1.2.3.4', MORNING);

    await expect(useCase.execute('5.6.7.8', MORNING)).resolves.toBeUndefined();
  });

  it('a cota volta no dia seguinte', async () => {
    await useCase.execute('1.2.3.4', MORNING);
    await useCase.execute('1.2.3.4', MORNING);

    const nextDay = new Date('2026-12-03T12:00:00Z');
    await expect(useCase.execute('1.2.3.4', nextDay)).resolves.toBeUndefined();
  });

  it('nunca guarda o IP em texto aberto', async () => {
    await useCase.execute('1.2.3.4', MORNING);

    expect([...usage.counts.keys()].join()).not.toMatch(/(^|\|)1\.2\.3\.4/);
    expect([...usage.counts.keys()][0]).toContain('hash(1.2.3.4)');
  });

  it('o dia segue o horário do Brasil: 22h em São Paulo ainda é o mesmo dia', () => {
    const lateNightInBrazil = new Date('2026-12-03T01:00:00Z');

    expect(AnonymousQuota.dayOf(lateNightInBrazil).toISOString()).toBe(
      '2026-12-02T00:00:00.000Z',
    );
  });
});
