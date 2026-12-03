export abstract class DataEncryptor {
  abstract encrypt(plainText: string): string;
  abstract decrypt(payload: string): string;
}
