const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const CNPJ_PATTERN = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g;
const CPF_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const PHONE_PATTERN = /(\(\d{2}\)\s?)?\b9?\d{4}-\d{4}\b/g;
const CEP_PATTERN = /\b\d{2}\.?\d{3}-\d{3}\b/g;
const RG_PATTERN = /\b\d{1,2}\.\d{3}\.\d{3}-?[\dXx]\b/g;

const PATTERNS: RegExp[] = [
  EMAIL_PATTERN,
  CNPJ_PATTERN,
  CPF_PATTERN,
  PHONE_PATTERN,
  CEP_PATTERN,
  RG_PATTERN,
];

export class Anonymizer {
  private markerByValue = new Map<string, string>(); // dado original -> marcador
  private replacements = new Map<string, string>(); //marcador -> dado original

  //ida 
  anonymize(text: string): string { 
    let result = text;
    for (const pattern of PATTERNS) {
      result = result.replace(pattern, (value) => this.toMarker(value));
    }
    return result;
  }

  //volta
  restore(text: string): string {
    let result = text;
    for (const [marker, original] of this.replacements) {
      result = result.split(marker).join(original);
    }
    return result;
  }

  getReplacements(): Map<string, string> {
    return this.replacements;
  }

  private toMarker(value: string): string {
    const existing = this.markerByValue.get(value);
    if (existing !== undefined) {
      return existing;
    }

    const number = this.replacements.size + 1;
    const marker = '[DADO_PESSOAL_' + number + ']';

    this.markerByValue.set(value, marker);
    this.replacements.set(marker, value);
    return marker;
  }
}
