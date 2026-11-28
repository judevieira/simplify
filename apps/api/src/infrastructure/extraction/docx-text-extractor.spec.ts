import { readFileSync } from 'fs';
import { join } from 'path';
import { TextExtractionError } from '../../domain/document/text-extraction.error';
import { DocxTextExtractor } from './docx-text-extractor';

const FIXTURES = join(__dirname, '..', '..', '..', 'test', 'fixtures');

describe('DocxTextExtractor', () => {
  const extractor = new DocxTextExtractor();

  it('extrai o texto de um DOCX', async () => {
    const content = readFileSync(join(FIXTURES, 'contrato.docx'));

    const text = await extractor.extract(content);

    expect(text).toContain('O locatário deve pagar o aluguel até o dia 5.');
  });

  it('lança TextExtractionError para DOCX válido mas sem texto', async () => {
    const content = readFileSync(join(FIXTURES, 'vazio.docx'));

    await expect(extractor.extract(content)).rejects.toBeInstanceOf(
      TextExtractionError,
    );
  });

  it('lança TextExtractionError para arquivo que não é DOCX', async () => {
    const fakeDocx = Buffer.from('isto não é um arquivo docx');

    await expect(extractor.extract(fakeDocx)).rejects.toBeInstanceOf(
      TextExtractionError,
    );
  });
});
