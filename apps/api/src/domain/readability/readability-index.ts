export class ReadabilityIndex {
  static compute(text: string): number | null {
    const words = ReadabilityIndex.extractWords(text);
    if (words.length === 0) {
      return null;
    }

    const sentences = Math.max(ReadabilityIndex.countSentences(text), 1);
    let syllables = 0;
    for (const word of words) {
      syllables += ReadabilityIndex.countSyllables(word);
    }

    const wordsPerSentence = words.length / sentences;
    const syllablesPerWord = syllables / words.length;
    return 248.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord;
  }

  static countWords(text: string): number {
    return ReadabilityIndex.extractWords(text).length;
  }

  static countSentences(text: string): number {
    const pieces = text.split(/[.!?]+(?=\s|$)/u);
    return pieces.filter((piece) => /\p{L}/u.test(piece)).length;
  }

  static countSyllables(word: string): number {
    const lower = word.toLowerCase();
    const vowelGroups = lower.match(/[aeiouáéíóúâêôãõàü]+/g);
    const hiatuses = lower.match(/[aeiouâêôãõ][íú]/g);
    const total =
      (vowelGroups === null ? 0 : vowelGroups.length) +
      (hiatuses === null ? 0 : hiatuses.length);
    return Math.max(total, 1);
  }

  private static extractWords(text: string): string[] {
    const tokens = text.match(/[\p{L}\p{N}]+/gu);
    if (tokens === null) {
      return [];
    }
    return tokens.filter((token) => /\p{L}/u.test(token));
  }
}
