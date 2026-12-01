import { Injectable } from '@nestjs/common';
import { PDFParse } from 'pdf-parse';
import { OcrService } from '../../domain/document/ocr.service';
import { ScannedPageLimit } from '../../domain/document/scanned-page-limit';
import { TextExtractionError } from '../../domain/document/text-extraction.error';

const SCREENSHOT_SCALE = 2;
const MIN_CHARS_FOR_DIGITAL_PAGE = 30;

interface PdfPage {
  num: number;
  text: string;
}

@Injectable()
export class PdfTextExtractor {
  constructor(private readonly ocr: OcrService) {}

  async extract(content: Buffer): Promise<string> {
    const parser = new PDFParse({ data: content });
    try {
      const pages = await this.readTextLayer(parser);
      const scannedPageNumbers = pages
        .filter((page) => this.looksScanned(page))
        .map((page) => page.num);
      ScannedPageLimit.check(scannedPageNumbers.length);

      const ocrTexts = await this.readScannedPages(parser, scannedPageNumbers);

      const pageTexts = pages
        .map((page) => ocrTexts.get(page.num) ?? page.text)
        .filter((text) => text.trim() !== '');

      if (pageTexts.length === 0) {
        throw new TextExtractionError();
      }
      return pageTexts.join('\n\n');
    } finally {
      await parser.destroy();
    }
  }

  private looksScanned(page: PdfPage): boolean {
    const visibleChars = page.text.replace(/\s/g, '').length;
    return visibleChars < MIN_CHARS_FOR_DIGITAL_PAGE;
  }

  private async readTextLayer(parser: PDFParse): Promise<PdfPage[]> {
    try {
      const result = await parser.getText({ pageJoiner: '' });
      return result.pages;
    } catch {
      throw new TextExtractionError();
    }
  }

  private async readScannedPages(
    parser: PDFParse,
    pageNumbers: number[],
  ): Promise<Map<number, string>> {
    const texts = new Map<number, string>();
    if (pageNumbers.length === 0) {
      return texts;
    }

    let screenshots: { pageNumber: number; image: Buffer }[];
    try {
      const result = await parser.getScreenshot({
        partial: pageNumbers,
        scale: SCREENSHOT_SCALE,
        imageBuffer: true,
      });
      screenshots = result.pages.map((page) => ({
        pageNumber: page.pageNumber,
        image: Buffer.from(page.data),
      }));
    } catch {
      throw new TextExtractionError();
    }

    for (const screenshot of screenshots) {
      try {
        texts.set(
          screenshot.pageNumber,
          await this.ocr.recognize(screenshot.image),
        );
      } catch (error) {
        if (!(error instanceof TextExtractionError)) {
          throw error;
        }
      }
    }
    return texts;
  }
}
