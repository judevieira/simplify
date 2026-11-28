export class TextExtractionError extends Error {
  constructor() {
    super(
      'Não conseguimos extrair texto legível deste arquivo. Tente enviar uma imagem mais nítida ou o documento original.',
    );
    this.name = 'TextExtractionError';
  }
}
