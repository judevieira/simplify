import { readFileSync } from 'fs';
import { join } from 'path';
import { OcrService } from '../../domain/document/ocr.service';
import { ScannedPageLimit } from '../../domain/document/scanned-page-limit';
import { TextExtractionError } from '../../domain/document/text-extraction.error';
import { TooManyScannedPagesError } from '../../domain/document/too-many-scanned-pages.error';
import { TesseractOcrService } from '../ocr/tesseract-ocr.service';
import { PdfTextExtractor } from './pdf-text-extractor';

const FIXTURES = join(__dirname, '..', '..', '..', 'test', 'fixtures');

function fixture(name: string): Buffer {
  return readFileSync(join(FIXTURES, name));
}

describe('PdfTextExtractor', () => {
  const ocr = new TesseractOcrService();
  const extractor = new PdfTextExtractor(ocr);

  beforeAll(async () => {
    await ocr.onModuleInit();
  }, 60000);

  afterAll(async () => {
    await ocr.onModuleDestroy();
  });

  describe('PDF digital (com camada de texto)', () => {
    it('extrai o texto', async () => {
      const text = await extractor.extract(fixture('contrato.pdf'));

      expect(text).toContain('O locatário deve pagar o aluguel até o dia 5.');
    });

    it('não inclui marcadores de página no texto', async () => {
      const text = await extractor.extract(fixture('contrato.pdf'));

      expect(text).not.toContain('-- 1 of 1 --');
    });

    it('não usa o OCR quando o PDF já tem texto', async () => {
      const recognize = jest.spyOn(ocr, 'recognize');

      await extractor.extract(fixture('contrato.pdf'));

      expect(recognize).not.toHaveBeenCalled();
      recognize.mockRestore();
    });
  });

  describe('PDF escaneado (só imagem)', () => {
    it('lê o texto das páginas com OCR', async () => {
      const text = await extractor.extract(fixture('escaneado.pdf'));

      expect(text).toContain('O locatário deve pagar o aluguel até o dia 5.');
    }, 30000);

    it('ignora páginas em branco sem recusar o documento', async () => {
      const recognize = jest.spyOn(ocr, 'recognize');

      await extractor.extract(fixture('escaneado.pdf'));

      expect(recognize).toHaveBeenCalledTimes(2);
      recognize.mockRestore();
    }, 30000);

    it('lança TextExtractionError quando nenhuma página tem texto legível', async () => {
      await expect(
        extractor.extract(fixture('sem-texto.pdf')),
      ).rejects.toBeInstanceOf(TextExtractionError);
    }, 30000);
  });

  describe('PDF misto (páginas digitais e escaneadas)', () => {
    it('junta o texto digital e o texto lido por OCR, na ordem das páginas', async () => {
      const text = await extractor.extract(fixture('misto.pdf'));

      const digital = text.indexOf(
        'O autor pede indenização por danos morais.',
      );
      const scanned = text.indexOf(
        'O locatário deve pagar o aluguel até o dia 5.',
      );
      expect(digital).toBeGreaterThanOrEqual(0);
      expect(scanned).toBeGreaterThan(digital);
    }, 30000);

    it('trata como escaneada a página que só tem o número da página como texto', async () => {
      const recognize = jest.spyOn(ocr, 'recognize');

      await extractor.extract(fixture('misto.pdf'));

      // página 2 (imagem + "2") e página 3 (em branco); a página 1 é digital
      expect(recognize).toHaveBeenCalledTimes(2);
      recognize.mockRestore();
    }, 30000);
  });

  describe('limite de páginas escaneadas', () => {
    let fakeOcr: { recognize: jest.Mock };
    let extractorWithFakeOcr: PdfTextExtractor;

    beforeEach(() => {
      fakeOcr = { recognize: jest.fn().mockResolvedValue('texto da página') };
      extractorWithFakeOcr = new PdfTextExtractor(fakeOcr);
    });

    it('aceita um PDF com exatamente o limite de páginas escaneadas', async () => {
      await extractorWithFakeOcr.extract(fixture('escaneado-20-paginas.pdf'));

      expect(fakeOcr.recognize).toHaveBeenCalledTimes(
        ScannedPageLimit.MAX_PAGES,
      );
    }, 30000);

    it('recusa um PDF acima do limite antes de rodar o OCR', async () => {
      await expect(
        extractorWithFakeOcr.extract(fixture('escaneado-21-paginas.pdf')),
      ).rejects.toBeInstanceOf(TooManyScannedPagesError);
      expect(fakeOcr.recognize).not.toHaveBeenCalled();
    });

    it('não conta páginas digitais no limite', async () => {
      await expect(
        extractorWithFakeOcr.extract(fixture('contrato.pdf')),
      ).resolves.toContain('O locatário deve pagar o aluguel até o dia 5.');
    });
  });

  it('lança TextExtractionError para arquivo que não é PDF', async () => {
    const fakePdf = Buffer.from('isto não é um arquivo pdf');

    await expect(extractor.extract(fakePdf)).rejects.toBeInstanceOf(
      TextExtractionError,
    );
  });

  it('repassa erros inesperados do OCR em vez de escondê-los', async () => {
    const brokenOcr: OcrService = {
      recognize: () => Promise.reject(new Error('OCR fora do ar')),
    };
    const extractorWithBrokenOcr = new PdfTextExtractor(brokenOcr);

    await expect(
      extractorWithBrokenOcr.extract(fixture('escaneado.pdf')),
    ).rejects.toThrow('OCR fora do ar');
  });
});
