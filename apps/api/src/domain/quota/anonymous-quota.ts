export class AnonymousQuota {
  static readonly DAILY_LIMIT = 2;

  /** O "dia" da cota é o dia no Brasil, guardado como meia-noite UTC dessa data. */
  static dayOf(now: Date): Date {
    const brazilDate = now.toLocaleDateString('en-CA', {
      timeZone: 'America/Sao_Paulo',
    });
    return new Date(`${brazilDate}T00:00:00Z`);
  }
}
