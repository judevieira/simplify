import { Email } from './email';
import { InvalidRegistrationError } from './invalid-registration.error';

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class RegistrationRules {
  static readonly MIN_PASSWORD_LENGTH = 8;

  static normalizeName(name: string): string {
    const normalized = name.trim();
    if (normalized === '') {
      throw new InvalidRegistrationError('Informe seu nome.');
    }
    return normalized;
  }

  static normalizeEmail(email: string): string {
    const normalized = Email.normalize(email);
    if (!EMAIL_FORMAT.test(normalized)) {
      throw new InvalidRegistrationError('Informe um e-mail válido.');
    }
    return normalized;
  }

  static checkPassword(password: string): void {
    const strong =
      password.length >= RegistrationRules.MIN_PASSWORD_LENGTH &&
      /[A-Za-z]/.test(password) &&
      /\d/.test(password);
    if (!strong) {
      throw new InvalidRegistrationError(
        `A senha deve ter pelo menos ${RegistrationRules.MIN_PASSWORD_LENGTH} caracteres, com letras e números.`,
      );
    }
  }

  static checkTermsAccepted(accepted: boolean): void {
    if (!accepted) {
      throw new InvalidRegistrationError(
        'Você precisa aceitar os Termos de Uso para criar a conta.',
      );
    }
  }
}
