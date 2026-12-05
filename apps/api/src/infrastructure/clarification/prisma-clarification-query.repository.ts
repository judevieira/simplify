import { Injectable } from '@nestjs/common';
import {
  ClarificationQuery,
  NewClarificationQuery,
} from '../../domain/clarification/clarification-query';
import { ClarificationQueryRepository } from '../../domain/clarification/clarification-query.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaClarificationQueryRepository extends ClarificationQueryRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(query: NewClarificationQuery): Promise<ClarificationQuery> {
    const [created] = await this.prisma.$transaction([
      this.prisma.clarificationQuery.create({ data: query }),
      this.prisma.conversation.update({
        where: { id: query.conversationId },
        data: { updatedAt: new Date() },
      }),
    ]);
    return created;
  }

  listByConversation(conversationId: string): Promise<ClarificationQuery[]> {
    return this.prisma.clarificationQuery.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async listRecent(
    conversationId: string,
    limit: number,
  ): Promise<ClarificationQuery[]> {
    const newestFirst = await this.prisma.clarificationQuery.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return newestFirst.reverse();
  }
}
