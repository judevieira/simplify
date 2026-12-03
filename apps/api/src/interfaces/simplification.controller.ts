import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SimplificationResponse } from '@simplify/shared';
import {
  SaveTarget,
  SimplifyAndSaveUseCase,
} from '../application/document/simplify-and-save.use-case';
import { SimplifyDocumentUseCase } from '../application/simplify-document.use-case';
import { SimplifyTextUseCase } from '../application/simplify-text.use-case';
import { FileSizeLimit } from '../domain/document/file-size-limit';
import { AnonymousQuotaGuard } from './auth/anonymous-quota.guard';
import { OptionalUserId } from './auth/current-user-id.decorator';
import { OptionalJwtAuthGuard } from './auth/optional-jwt-auth.guard';
import { DomainErrorFilter } from './domain-error.filter';

interface SimplifyRequestBody {
  text?: unknown;
  conversationId?: unknown;
}

@Controller('simplificacoes')
@UseGuards(OptionalJwtAuthGuard, AnonymousQuotaGuard)
@UseFilters(DomainErrorFilter)
export class SimplificationController {
  constructor(
    private readonly simplifyText: SimplifyTextUseCase,
    private readonly simplifyDocument: SimplifyDocumentUseCase,
    private readonly simplifyAndSave: SimplifyAndSaveUseCase,
  ) {}

  @Post()
  @HttpCode(200)
  simplify(
    @Body() body: SimplifyRequestBody,
    @OptionalUserId() userId: string | undefined,
  ): Promise<SimplificationResponse> {
    if (typeof body?.text !== 'string') {
      throw new BadRequestException(
        'Envie o texto do documento no campo "text".',
      );
    }
    const target = this.saveTargetFrom(userId, body);
    return target === null
      ? this.simplifyText.execute(body.text)
      : this.simplifyAndSave.fromText(body.text, target);
  }

  @Post('arquivo')
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: FileSizeLimit.MAX_BYTES },
    }),
  )
  simplifyFile(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: SimplifyRequestBody,
    @OptionalUserId() userId: string | undefined,
  ): Promise<SimplificationResponse> {
    if (file === undefined) {
      throw new BadRequestException(
        'Envie o arquivo do documento no campo "file".',
      );
    }
    const document = { fileName: file.originalname, content: file.buffer };
    const target = this.saveTargetFrom(userId, body);
    return target === null
      ? this.simplifyDocument.execute(document)
      : this.simplifyAndSave.fromFile(document, target);
  }

  private saveTargetFrom(
    userId: string | undefined,
    body: SimplifyRequestBody | undefined,
  ): SaveTarget | null {
    const conversationId = body?.conversationId;
    if (conversationId !== undefined && typeof conversationId !== 'string') {
      throw new BadRequestException(
        'O campo "conversationId" deve ser o id de uma conversa.',
      );
    }
    if (userId === undefined) {
      if (conversationId !== undefined) {
        throw new UnauthorizedException('Faça login para continuar.');
      }
      return null;
    }
    return { userId, conversationId };
  }
}
