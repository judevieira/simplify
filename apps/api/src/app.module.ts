import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './interfaces/app.controller';
import { AppService } from './application/app.service';
import { AIEngineStrategy } from './domain/ai/ai-engine.strategy';
import { TranslationCacheRepository } from './domain/cache/translation-cache.repository';
import { GeminiEngine } from './infrastructure/ai/gemini.engine';
import { PrismaTranslationCacheRepository } from './infrastructure/cache/prisma-translation-cache.repository';
import { PrismaService } from './infrastructure/prisma/prisma.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AppController],
  providers: [
    AppService,
    PrismaService,
    {
      provide: TranslationCacheRepository,
      useClass: PrismaTranslationCacheRepository,
    },
    { provide: AIEngineStrategy, useClass: GeminiEngine },
  ],
})
export class AppModule {}
