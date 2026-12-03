import { Injectable } from '@nestjs/common';
import { AnonymousUsageRepository } from '../../domain/quota/anonymous-usage.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaAnonymousUsageRepository extends AnonymousUsageRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async increment(ipHash: string, day: Date): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "AnonymousUsage" ("ipHash", "date", "count")
      VALUES (${ipHash}, ${day}, 1)
      ON CONFLICT ("ipHash", "date")
      DO UPDATE SET "count" = "AnonymousUsage"."count" + 1
      RETURNING "count"`;
    return rows[0].count;
  }
}
