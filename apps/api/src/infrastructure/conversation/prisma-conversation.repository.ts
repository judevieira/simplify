import { Injectable } from '@nestjs/common';
import { Conversation } from '../../domain/conversation/conversation';
import { ConversationRepository } from '../../domain/conversation/conversation.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaConversationRepository extends ConversationRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  create(userId: string, title: string): Promise<Conversation> {
    return this.prisma.conversation.create({ data: { userId, title } });
  }

  listByUser(userId: string): Promise<Conversation[]> {
    return this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  findByIdForUser(id: string, userId: string): Promise<Conversation | null> {
    return this.prisma.conversation.findFirst({ where: { id, userId } });
  }

  rename(id: string, title: string): Promise<Conversation> {
    return this.prisma.conversation.update({ where: { id }, data: { title } });
  }

  async deleteForUser(id: string, userId: string): Promise<boolean> {
    // O filtro por userId na mesma operação impede apagar a conversa de outra pessoa.
    const { count } = await this.prisma.conversation.deleteMany({
      where: { id, userId },
    });
    return count > 0;
  }
}
