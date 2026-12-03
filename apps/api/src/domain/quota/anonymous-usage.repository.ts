export abstract class AnonymousUsageRepository {
  /** Soma 1 ao contador do IP no dia e devolve o total já somado. */
  abstract increment(ipHash: string, day: Date): Promise<number>;
}
