export class AIEngineUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AIEngineUnavailableError';
  }
}
