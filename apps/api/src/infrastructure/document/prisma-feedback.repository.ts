import { Injectable } from '@nestjs/common';
import { FeedbackRepository } from '../../domain/document/feedback.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaFeedbackRepository extends FeedbackRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async save(documentId: string, isPositive: boolean): Promise<void> {
    await this.prisma.feedback.upsert({
      where: { documentId },
      create: { documentId, isPositive },
      update: { isPositive },
    });
  }

  async findByDocument(documentId: string): Promise<boolean | null> {
    const feedback = await this.prisma.feedback.findUnique({
      where: { documentId },
      select: { isPositive: true },
    });
    return feedback?.isPositive ?? null;
  }
}
