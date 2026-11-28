export class FileTooLargeError extends Error {
  constructor() {
    super('Arquivo excede o limite de 5MB permitido.');
    this.name = 'FileTooLargeError';
  }
}
