export class CharacterCounter {
  static count(text: string): number {
    const normalized = text.trim().replace(/\s+/g, ' ');
    return Array.from(normalized).length;
  }
}
