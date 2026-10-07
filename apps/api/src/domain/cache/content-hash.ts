import { createHash } from 'crypto';

export class ContentHash {
  static compute(anonymizedText: string): string {
    const normalized = anonymizedText.trim().replace(/\s+/g, ' ');
    return createHash('sha256').update(normalized).digest('hex');
  }
}
