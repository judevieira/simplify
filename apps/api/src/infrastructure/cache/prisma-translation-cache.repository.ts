import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SimplificationResult } from '@simplify/shared';
import {
  CACHE_TTL_DAYS,
  TranslationCacheRepository,
} from '../../domain/cache/translation-cache.repository';
import { PrismaService } from '../prisma/prisma.service';

const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class PrismaTranslationCacheRepository extends TranslationCacheRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findValidByHash(
    contentHash: string,
  ): Promise<SimplificationResult | null> {
    const entry = await this.prisma.translationCache.findUnique({
      where: { contentHash },
    });

    if (entry === null || entry.expiresAt <= new Date()) {
      return null;
    }

    return entry.translationPayload as unknown as SimplificationResult;
  }

  async save(
    contentHash: string,
    anonymizedSourceText: string,
    result: SimplificationResult,
  ): Promise<void> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + CACHE_TTL_DAYS * ONE_DAY_IN_MS);
    const translationPayload = result as unknown as Prisma.InputJsonValue;

    await this.prisma.translationCache.upsert({
      where: { contentHash },
      create: {
        contentHash,
        anonymizedSourceText,
        translationPayload,
        createdAt: now,
        expiresAt,
      },
      update: {
        anonymizedSourceText,
        translationPayload,
        createdAt: now,
        expiresAt,
      },
    });
  }

  async deleteExpired(now: Date): Promise<number> {
    const { count } = await this.prisma.translationCache.deleteMany({
      where: { expiresAt: { lte: now } },
    });
    return count;
  }
}
