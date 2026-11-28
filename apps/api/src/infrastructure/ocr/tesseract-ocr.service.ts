import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { dirname, join } from 'path';
import { createWorker, OEM, Worker } from 'tesseract.js';
import { OcrService } from '../../domain/document/ocr.service';
import { TextExtractionError } from '../../domain/document/text-extraction.error';

const PORTUGUESE_DATA_DIR = join(
  dirname(require.resolve('@tesseract.js-data/por/package.json')),
  '4.0.0_best_int',
);

@Injectable()
export class TesseractOcrService
  extends OcrService
  implements OnModuleInit, OnModuleDestroy
{
  private worker: Worker | null = null;

  async onModuleInit(): Promise<void> {
    this.worker = await createWorker('por', OEM.LSTM_ONLY, {
      langPath: PORTUGUESE_DATA_DIR,
      gzip: true,
      cacheMethod: 'none',
      errorHandler: () => undefined,
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.terminate();
    this.worker = null;
  }

  async recognize(image: Buffer): Promise<string> {
    if (this.worker === null) {
      throw new Error('O OCR ainda não foi iniciado.');
    }

    let text: string;
    try {
      const result = await this.worker.recognize(image);
      text = result.data.text;
    } catch {
      throw new TextExtractionError();
    }

    if (text.trim() === '') {
      throw new TextExtractionError();
    }
    return text;
  }
}
