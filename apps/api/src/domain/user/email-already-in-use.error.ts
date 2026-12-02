export class EmailAlreadyInUseError extends Error {
  constructor() {
    super('Este e-mail já está em uso. Tente fazer login.');
    this.name = 'EmailAlreadyInUseError';
  }
}
