import { Injectable } from '@nestjs/common';
import { Document as DocumentRow, Prisma } from '@prisma/client';
import { SimplificationResult } from '@simplify/shared';
import {
  NewSavedDocument,
  SavedDocument,
  SavedDocumentSummary,
} from '../../domain/document/saved-document';
import { SavedDocumentRepository } from '../../domain/document/saved-document.repository';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaSavedDocumentRepository extends SavedDocumentRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(document: NewSavedDocument): Promise<SavedDocument> {
    const { translationPayload, ...columns } = document;
    const [created] = await this.prisma.$transaction([
      this.prisma.document.create({
        data: {
          ...columns,
          translationPayload:
            translationPayload as unknown as Prisma.InputJsonValue,
        },
      }),
      this.prisma.conversation.update({
        where: { id: document.conversationId },
        data: { updatedAt: new Date() },
      }),
    ]);

    return this.toDomain(created);
  }

  listByConversation(conversationId: string): Promise<SavedDocumentSummary[]> {
    return this.prisma.document.findMany({
      where: { conversationId },
      select: { id: true, title: true, inputType: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findAllByConversation(
    conversationId: string,
  ): Promise<SavedDocument[]> {
    const rows = await this.prisma.document.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  async findByIdForUser(
    id: string,
    userId: string,
  ): Promise<SavedDocument | null> {
    const row = await this.prisma.document.findFirst({
      where: { id, conversation: { userId } },
    });
    return row === null ? null : this.toDomain(row);
  }

  private toDomain(row: DocumentRow): SavedDocument {
    return {
      ...row,
      translationPayload:
        row.translationPayload as unknown as SimplificationResult,
    };
  }
}
