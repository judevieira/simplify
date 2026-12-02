export class Email {
  static normalize(raw: string): string {
    return raw.trim().toLowerCase();
  }
}
