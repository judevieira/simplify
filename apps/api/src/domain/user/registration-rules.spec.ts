import { InvalidRegistrationError } from './invalid-registration.error';
import { RegistrationRules } from './registration-rules';

describe('RegistrationRules', () => {
  describe('nome', () => {
    it('recusa nome vazio', () => {
      expect(() => RegistrationRules.normalizeName('')).toThrow(
        InvalidRegistrationError,
      );
    });

    it('recusa nome só com espaços', () => {
      expect(() => RegistrationRules.normalizeName('   ')).toThrow(
        'Informe seu nome.',
      );
    });

    it('remove espaços das pontas', () => {
      expect(RegistrationRules.normalizeName('  Maria Silva ')).toBe(
        'Maria Silva',
      );
    });
  });

  describe('e-mail', () => {
    it('recusa e-mail sem @', () => {
      expect(() => RegistrationRules.normalizeEmail('maria.email.com')).toThrow(
        'Informe um e-mail válido.',
      );
    });

    it('recusa e-mail sem domínio', () => {
      expect(() => RegistrationRules.normalizeEmail('maria@email')).toThrow(
        InvalidRegistrationError,
      );
    });

    it('deixa o e-mail em minúsculas e sem espaços', () => {
      expect(RegistrationRules.normalizeEmail('  Maria@Email.COM ')).toBe(
        'maria@email.com',
      );
    });
  });

  describe('senha', () => {
    it('recusa senha com menos de 8 caracteres', () => {
      expect(() => RegistrationRules.checkPassword('senha12')).toThrow(
        InvalidRegistrationError,
      );
    });

    it('recusa senha só com letras', () => {
      expect(() => RegistrationRules.checkPassword('senhasenha')).toThrow(
        InvalidRegistrationError,
      );
    });

    it('recusa senha só com números', () => {
      expect(() => RegistrationRules.checkPassword('12345678')).toThrow(
        InvalidRegistrationError,
      );
    });

    it('explica a regra na mensagem', () => {
      expect(() => RegistrationRules.checkPassword('curta')).toThrow(
        'A senha deve ter pelo menos 8 caracteres, com letras e números.',
      );
    });

    it('aceita senha com 8 caracteres, letras e números', () => {
      expect(() => RegistrationRules.checkPassword('senha123')).not.toThrow();
    });
  });

  describe('termos de uso', () => {
    it('recusa quando os termos não foram aceitos', () => {
      expect(() => RegistrationRules.checkTermsAccepted(false)).toThrow(
        'Você precisa aceitar os Termos de Uso para criar a conta.',
      );
    });

    it('aceita quando os termos foram aceitos', () => {
      expect(() => RegistrationRules.checkTermsAccepted(true)).not.toThrow();
    });
  });
});
