/** Testa se o banco de dados responde. */
export abstract class DatabaseProbe {
  abstract isReachable(): Promise<boolean>;
}
