import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './interfaces/app.controller';
import { AppService } from './application/app.service';
import { SimplifyDocumentUseCase } from './application/simplify-document.use-case';
import { SimplifyTextUseCase } from './application/simplify-text.use-case';
import { AIEngineStrategy } from './domain/ai/ai-engine.strategy';
import { TranslationCacheRepository } from './domain/cache/translation-cache.repository';
import { DocumentTextExtractor } from './domain/document/document-text-extractor';
import { OcrService } from './domain/document/ocr.service';
import { GeminiEngine } from './infrastructure/ai/gemini.engine';
import { PrismaTranslationCacheRepository } from './infrastructure/cache/prisma-translation-cache.repository';
import { DocxTextExtractor } from './infrastructure/extraction/docx-text-extractor';
import { LocalDocumentTextExtractor } from './infrastructure/extraction/local-document-text-extractor';
import { PdfTextExtractor } from './infrastructure/extraction/pdf-text-extractor';
import { TesseractOcrService } from './infrastructure/ocr/tesseract-ocr.service';
import { PrismaService } from './infrastructure/prisma/prisma.service';
import { SimplificationController } from './interfaces/simplification.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AppController, SimplificationController],
  providers: [
    AppService,
    SimplifyTextUseCase,
    SimplifyDocumentUseCase,
    PrismaService,
    {
      provide: TranslationCacheRepository,
      useClass: PrismaTranslationCacheRepository,
    },
    { provide: AIEngineStrategy, useClass: GeminiEngine },
    { provide: OcrService, useClass: TesseractOcrService },
    { provide: DocumentTextExtractor, useClass: LocalDocumentTextExtractor },
    PdfTextExtractor,
    DocxTextExtractor,
  ],
})
export class AppModule {}
