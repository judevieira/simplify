import { Injectable } from '@nestjs/common';
import mammoth from 'mammoth';
import { TextExtractionError } from '../../domain/document/text-extraction.error';

@Injectable()
export class DocxTextExtractor {
  async extract(content: Buffer): Promise<string> {
    let text: string;
    try {
      const result = await mammoth.extractRawText({ buffer: content });
      text = result.value;
    } catch {
      throw new TextExtractionError();
    }

    if (text.trim() === '') {
      throw new TextExtractionError();
    }
    return text;
  }
}
