import { Module } from '@nestjs/common';
import { AppController } from './interfaces/app.controller';
import { AppService } from './application/app.service';
import { TranslationCacheRepository } from './domain/cache/translation-cache.repository';
import { PrismaTranslationCacheRepository } from './infrastructure/cache/prisma-translation-cache.repository';
import { PrismaService } from './infrastructure/prisma/prisma.service';

@Module({
  imports: [],
  controllers: [AppController],
  providers: [
    AppService,
    PrismaService,
    { provide: TranslationCacheRepository, useClass: PrismaTranslationCacheRepository },
  ],
})
export class AppModule {}
