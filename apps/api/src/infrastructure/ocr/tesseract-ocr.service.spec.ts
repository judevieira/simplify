import { readFileSync } from 'fs';
import { join } from 'path';
import { TextExtractionError } from '../../domain/document/text-extraction.error';
import { TesseractOcrService } from './tesseract-ocr.service';

const FIXTURES = join(__dirname, '..', '..', '..', 'test', 'fixtures');

describe('TesseractOcrService', () => {
  const ocr = new TesseractOcrService();

  beforeAll(async () => {
    await ocr.onModuleInit();
  }, 60000);

  afterAll(async () => {
    await ocr.onModuleDestroy();
  });

  it('lê o texto de uma imagem, incluindo acentos', async () => {
    const image = readFileSync(join(FIXTURES, 'contrato.png'));

    const text = await ocr.recognize(image);

    expect(text).toContain('O locatário deve pagar o aluguel até o dia 5.');
  }, 30000);

  it('lança TextExtractionError para imagem sem texto', async () => {
    const image = readFileSync(join(FIXTURES, 'sem-texto.png'));

    await expect(ocr.recognize(image)).rejects.toBeInstanceOf(
      TextExtractionError,
    );
  }, 30000);

  it('lança TextExtractionError para arquivo que não é imagem', async () => {
    const fakeImage = Buffer.from('isto não é uma imagem');

    await expect(ocr.recognize(fakeImage)).rejects.toBeInstanceOf(
      TextExtractionError,
    );
  }, 30000);

  it('recusa uso antes de iniciar o OCR', async () => {
    const notStarted = new TesseractOcrService();

    await expect(notStarted.recognize(Buffer.from(''))).rejects.toThrow(
      'O OCR ainda não foi iniciado.',
    );
  });
});
