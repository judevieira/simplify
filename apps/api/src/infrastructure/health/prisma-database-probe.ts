import { Injectable } from '@nestjs/common';
import { DatabaseProbe } from '../../domain/health/database-probe';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaDatabaseProbe extends DatabaseProbe {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async isReachable(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
