export class IncorrectPasswordError extends Error {
  constructor() {
    super('Senha incorreta. Nada foi excluído.');
    this.name = 'IncorrectPasswordError';
  }
}
