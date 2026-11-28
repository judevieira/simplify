export class UnsupportedFormatError extends Error {
  constructor() {
    super(
      'Formato de arquivo não suportado. Permita apenas PDF, DOCX ou Imagens.',
    );
    this.name = 'UnsupportedFormatError';
  }
}
