export class NonLegalContentError extends Error {
  constructor() {
    super(
      'Este conteúdo não parece ser de natureza jurídica. O Simplify é especializado na tradução de documentos legais.',
    );
    this.name = 'NonLegalContentError';
  }
}
