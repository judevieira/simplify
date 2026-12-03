import { Injectable } from '@nestjs/common';
import { SimplificationResponse } from '@simplify/shared';
import {
  DocumentFormat,
  DocumentFormatDetector,
} from '../domain/document/document-format';
import { DocumentTextExtractor } from '../domain/document/document-text-extractor';
import { FileSizeLimit } from '../domain/document/file-size-limit';
import { SimplifyTextUseCase } from './simplify-text.use-case';

export interface UploadedDocument {
  fileName: string;
  content: Buffer;
}

export interface ExtractedDocument {
  format: DocumentFormat;
  text: string;
}

@Injectable()
export class SimplifyDocumentUseCase {
  constructor(
    private readonly extractor: DocumentTextExtractor,
    private readonly simplifyText: SimplifyTextUseCase,
  ) {}

  async execute(document: UploadedDocument): Promise<SimplificationResponse> {
    const { text } = await this.extract(document);
    return this.simplifyText.execute(text);
  }

  async extract(document: UploadedDocument): Promise<ExtractedDocument> {
    const format = DocumentFormatDetector.detect(document.fileName);
    FileSizeLimit.check(document.content.length);

    const text = await this.extractor.extract(format, document.content);
    return { format, text };
  }
}
