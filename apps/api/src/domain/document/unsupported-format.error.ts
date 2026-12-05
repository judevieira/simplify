export class UnsupportedFormatError extends Error {
  constructor() {
    super(
      'Formato de arquivo não suportado. Envie um arquivo PDF, DOCX, JPG ou PNG.',
    );
    this.name = 'UnsupportedFormatError';
  }
}
