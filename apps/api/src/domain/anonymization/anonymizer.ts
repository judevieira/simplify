const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
// 00.000.000/0000-00, com ou sem pontuação; aceita "." no lugar da "/".
const CNPJ_PATTERN = /\b\d{2}\.?\d{3}\.?\d{3}[/.]?\d{4}-?\d{2}\b/g;
// 000.000.000-00, com ou sem pontuação; aceita "." no lugar do "-" e espaços entre os grupos.
const CPF_PATTERN = /\b\d{3}[.\s]?\d{3}[.\s]?\d{3}[-.\s]?\d{2}\b/g;
// 0800 000 0000 (e 0300, 0500, 0900).
const TOLL_FREE_PATTERN = /\b0[3589]00[\s-]?\d{3}[\s-]?\d{4}\b/g;
// DDD opcional ((11), 11 ou +55 11), 9 opcional (às vezes separado por espaço),
// 4 dígitos, hífen ou espaço, 4 dígitos.
const PHONE_PATTERN =
  /(?:\+55\s?)?(?:\(\d{2}\)\s?|\b\d{2}\s)?\b(?:9\s?)?\d{4}[-\s]\d{4}\b/g;
const CEP_PATTERN = /\b\d{2}\.?\d{3}-\d{3}\b/g;
// CEP só com dígitos: só logo depois da palavra "CEP", porque 8 dígitos soltos
// podem ser qualquer outro número.
const CEP_DIGITS_PATTERN = /(?<=\bCEP\s?(?:n[º°.]?\s?)?:?\s?)\d{8}\b/gi;
// RG no formato de SP (12.345.678-9), em qualquer lugar do texto.
const RG_PATTERN = /\b\d{1,2}\.\d{3}\.\d{3}-?[\dXx]\b/g;
// Os outros formatos de RG variam por estado (1.234.567, MG-12.345.678,
// 1098765432, 7654321): só logo depois de "RG" ou "identidade".
const RG_AFTER_KEYWORD_PATTERN =
  /(?<=\b(?:RG|R\.G\.|[Ii]dentidade)\b[^\d\n]{0,20})(?:[A-Z]{2}[-\s]?)?\d[\d.]{4,12}(?:-?[\dXx])?\b/g;

// A ordem importa: os padrões mais específicos vêm antes, para um número não
// ser cortado ao meio por um padrão mais genérico.
const PATTERNS: RegExp[] = [
  EMAIL_PATTERN,
  CNPJ_PATTERN,
  CPF_PATTERN,
  TOLL_FREE_PATTERN,
  PHONE_PATTERN,
  CEP_PATTERN,
  CEP_DIGITS_PATTERN,
  RG_PATTERN,
  RG_AFTER_KEYWORD_PATTERN,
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
