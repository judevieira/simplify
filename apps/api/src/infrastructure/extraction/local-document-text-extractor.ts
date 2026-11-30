import { Injectable } from '@nestjs/common';
import { DocumentFormat } from '../../domain/document/document-format';
import { DocumentTextExtractor } from '../../domain/document/document-text-extractor';
import { OcrService } from '../../domain/document/ocr.service';
import { DocxTextExtractor } from './docx-text-extractor';
import { PdfTextExtractor } from './pdf-text-extractor';

@Injectable()
export class LocalDocumentTextExtractor extends DocumentTextExtractor {
  constructor(
    private readonly pdf: PdfTextExtractor,
    private readonly docx: DocxTextExtractor,
    private readonly ocr: OcrService,
  ) {
    super();
  }

  extract(format: DocumentFormat, content: Buffer): Promise<string> {
    switch (format) {
      case DocumentFormat.PDF:
        return this.pdf.extract(content);
      case DocumentFormat.DOCX:
        return this.docx.extract(content);
      case DocumentFormat.IMAGE:
        return this.ocr.recognize(content);
    }
  }
}
