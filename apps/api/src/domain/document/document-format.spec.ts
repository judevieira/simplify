import { DocumentFormat, DocumentFormatDetector } from './document-format';
import { UnsupportedFormatError } from './unsupported-format.error';

describe('DocumentFormatDetector', () => {
  it('reconhece PDF', () => {
    expect(DocumentFormatDetector.detect('contrato.pdf')).toBe(
      DocumentFormat.PDF,
    );
  });

  it('reconhece DOCX com extensão em maiúsculas', () => {
    expect(DocumentFormatDetector.detect('CONTRATO.DOCX')).toBe(
      DocumentFormat.DOCX,
    );
  });

  it('trata jpg, jpeg e png como imagem', () => {
    for (const name of ['foto.jpg', 'foto.jpeg', 'foto.png']) {
      expect(DocumentFormatDetector.detect(name)).toBe(DocumentFormat.IMAGE);
    }
  });

  it('recusa extensão proibida', () => {
    expect(() => DocumentFormatDetector.detect('script_malicioso.exe')).toThrow(
      UnsupportedFormatError,
    );
  });

  it('recusa arquivo disfarçado com extensão dupla', () => {
    expect(() => DocumentFormatDetector.detect('contrato.pdf.exe')).toThrow(
      UnsupportedFormatError,
    );
  });

  it('recusa arquivo sem extensão', () => {
    expect(() => DocumentFormatDetector.detect('contrato')).toThrow(
      UnsupportedFormatError,
    );
  });
});
