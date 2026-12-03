import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { AesGcmDataEncryptor } from './aes-gcm-data-encryptor';

function encryptorWithKey(key: string): AesGcmDataEncryptor {
  return new AesGcmDataEncryptor(new ConfigService({ ENCRYPTION_KEY: key }));
}

const KEY = randomBytes(32).toString('base64');
const MAP_JSON = JSON.stringify({
  '[DADO_PESSOAL_1]': '123.456.789-00',
  '[DADO_PESSOAL_2]': 'joão@email.com',
});

describe('AesGcmDataEncryptor', () => {
  const encryptor = encryptorWithKey(KEY);

  it('decifra de volta o texto original, com acentos', () => {
    const payload = encryptor.encrypt(MAP_JSON);

    expect(encryptor.decrypt(payload)).toBe(MAP_JSON);
  });

  it('o texto cifrado não contém os dados originais', () => {
    const payload = encryptor.encrypt(MAP_JSON);

    expect(payload).not.toContain('123.456.789-00');
    expect(payload).not.toContain('DADO_PESSOAL');
  });

  it('o mesmo texto cifrado duas vezes gera resultados diferentes', () => {
    expect(encryptor.encrypt(MAP_JSON)).not.toBe(encryptor.encrypt(MAP_JSON));
  });

  it('falha ao decifrar um conteúdo adulterado', () => {
    const [iv, tag, encrypted] = encryptor.encrypt(MAP_JSON).split(':');
    const bytes = Buffer.from(encrypted, 'base64');
    bytes[0] = bytes[0] ^ 1;
    const tampered = [iv, tag, bytes.toString('base64')].join(':');

    expect(() => encryptor.decrypt(tampered)).toThrow();
  });

  it('falha ao decifrar com outra chave', () => {
    const payload = encryptor.encrypt(MAP_JSON);
    const other = encryptorWithKey(randomBytes(32).toString('base64'));

    expect(() => other.decrypt(payload)).toThrow();
  });

  it('recusa chave com tamanho errado', () => {
    expect(() => encryptorWithKey(randomBytes(16).toString('base64'))).toThrow(
      'ENCRYPTION_KEY deve ter 32 bytes, em base64.',
    );
  });
});
