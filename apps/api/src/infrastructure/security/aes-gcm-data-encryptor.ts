import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { DataEncryptor } from '../../domain/security/data-encryptor';

const ALGORITHM = 'aes-256-gcm';
const KEY_BYTES = 32;
const IV_BYTES = 12;

@Injectable()
export class AesGcmDataEncryptor extends DataEncryptor {
  private readonly key: Buffer;

  constructor(config: ConfigService) {
    super();
    this.key = Buffer.from(
      config.getOrThrow<string>('ENCRYPTION_KEY'),
      'base64',
    );
    if (this.key.length !== KEY_BYTES) {
      throw new Error('ENCRYPTION_KEY deve ter 32 bytes, em base64.');
    }
  }

  encrypt(plainText: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);
    const encrypted = Buffer.concat([
      cipher.update(plainText, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return [iv, tag, encrypted]
      .map((part) => part.toString('base64'))
      .join(':');
  }

  decrypt(payload: string): string {
    const [iv, tag, encrypted] = payload
      .split(':')
      .map((part) => Buffer.from(part, 'base64'));
    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString('utf8');
  }
}
