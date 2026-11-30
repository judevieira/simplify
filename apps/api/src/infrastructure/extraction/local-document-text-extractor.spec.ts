import { DocumentFormat } from '../../domain/document/document-format';
import { OcrService } from '../../domain/document/ocr.service';
import { DocxTextExtractor } from './docx-text-extractor';
import { LocalDocumentTextExtractor } from './local-document-text-extractor';
import { PdfTextExtractor } from './pdf-text-extractor';

describe('LocalDocumentTextExtractor', () => {
  const content = Buffer.from('conteúdo do arquivo');

  let pdf: { extract: jest.Mock };
  let docx: { extract: jest.Mock };
  let ocr: { recognize: jest.Mock };
  let extractor: LocalDocumentTextExtractor;

  beforeEach(() => {
    pdf = { extract: jest.fn().mockResolvedValue('texto do pdf') };
    docx = { extract: jest.fn().mockResolvedValue('texto do docx') };
    ocr = { recognize: jest.fn().mockResolvedValue('texto da imagem') };
    extractor = new LocalDocumentTextExtractor(
      pdf as unknown as PdfTextExtractor,
      docx as unknown as DocxTextExtractor,
      ocr as OcrService,
    );
  });

  it('usa o extrator de PDF para PDF', async () => {
    const text = await extractor.extract(DocumentFormat.PDF, content);

    expect(text).toBe('texto do pdf');
    expect(pdf.extract).toHaveBeenCalledWith(content);
    expect(docx.extract).not.toHaveBeenCalled();
    expect(ocr.recognize).not.toHaveBeenCalled();
  });

  it('usa o extrator de DOCX para DOCX', async () => {
    const text = await extractor.extract(DocumentFormat.DOCX, content);

    expect(text).toBe('texto do docx');
    expect(docx.extract).toHaveBeenCalledWith(content);
    expect(pdf.extract).not.toHaveBeenCalled();
    expect(ocr.recognize).not.toHaveBeenCalled();
  });

  it('usa o OCR para imagens', async () => {
    const text = await extractor.extract(DocumentFormat.IMAGE, content);

    expect(text).toBe('texto da imagem');
    expect(ocr.recognize).toHaveBeenCalledWith(content);
    expect(pdf.extract).not.toHaveBeenCalled();
    expect(docx.extract).not.toHaveBeenCalled();
  });
});
