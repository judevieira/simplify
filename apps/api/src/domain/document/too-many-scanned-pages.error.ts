export class TooManyScannedPagesError extends Error {
  constructor(maxPages: number) {
    super(
      `Este documento tem mais de ${maxPages} páginas escaneadas. Envie apenas as páginas principais ou, se tiver, o arquivo original em formato digital.`,
    );
    this.name = 'TooManyScannedPagesError';
  }
}
