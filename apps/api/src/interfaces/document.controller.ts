import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Put,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import {
  DocumentView,
  GetDocumentUseCase,
} from '../application/document/get-document.use-case';
import { ListDocumentsUseCase } from '../application/document/list-documents.use-case';
import {
  FeedbackView,
  RateDocumentUseCase,
} from '../application/document/rate-document.use-case';
import { SavedDocumentSummary } from '../domain/document/saved-document';
import { CurrentUserId } from './auth/current-user-id.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { DomainErrorFilter } from './domain-error.filter';

interface FeedbackRequestBody {
  isPositive?: unknown;
}

@Controller()
@UseGuards(JwtAuthGuard)
@UseFilters(DomainErrorFilter)
export class DocumentController {
  constructor(
    private readonly listDocuments: ListDocumentsUseCase,
    private readonly getDocument: GetDocumentUseCase,
    private readonly rateDocument: RateDocumentUseCase,
  ) {}

  @Get('conversas/:id/documentos')
  list(
    @CurrentUserId() userId: string,
    @Param('id') conversationId: string,
  ): Promise<SavedDocumentSummary[]> {
    return this.listDocuments.execute(userId, conversationId);
  }

  @Get('documentos/:id')
  get(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<DocumentView> {
    return this.getDocument.execute(userId, id);
  }

  @Put('documentos/:id/feedback')
  rate(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() body: FeedbackRequestBody,
  ): Promise<FeedbackView> {
    if (typeof body?.isPositive !== 'boolean') {
      throw new BadRequestException(
        'Envie a avaliação no campo "isPositive" (true ou false).',
      );
    }
    return this.rateDocument.execute(userId, id, body.isPositive);
  }
}
