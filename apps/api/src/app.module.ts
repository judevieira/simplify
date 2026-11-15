import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './interfaces/app.controller';
import { AppService } from './application/app.service';
import { SimplifyTextUseCase } from './application/simplify-text.use-case';
import { AIEngineStrategy } from './domain/ai/ai-engine.strategy';
import { TranslationCacheRepository } from './domain/cache/translation-cache.repository';
import { GeminiEngine } from './infrastructure/ai/gemini.engine';
import { PrismaTranslationCacheRepository } from './infrastructure/cache/prisma-translation-cache.repository';
import { PrismaService } from './infrastructure/prisma/prisma.service';
import { SimplificationController } from './interfaces/simplification.controller';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AppController, SimplificationController],
  providers: [
    AppService,
    SimplifyTextUseCase,
    PrismaService,
    {
      provide: TranslationCacheRepository,
      useClass: PrismaTranslationCacheRepository,
    },
    { provide: AIEngineStrategy, useClass: GeminiEngine },
  ],
})
export class AppModule {}
