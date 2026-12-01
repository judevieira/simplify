import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SimplificationResponse } from '@simplify/shared';
import { SimplifyDocumentUseCase } from '../application/simplify-document.use-case';
import { SimplifyTextUseCase } from '../application/simplify-text.use-case';
import { FileSizeLimit } from '../domain/document/file-size-limit';
import { DomainErrorFilter } from './domain-error.filter';

interface SimplifyRequestBody {
  text?: unknown;
}

@Controller('simplificacoes')
@UseFilters(DomainErrorFilter)
export class SimplificationController {
  constructor(
    private readonly simplifyText: SimplifyTextUseCase,
    private readonly simplifyDocument: SimplifyDocumentUseCase,
  ) {}

  @Post()
  @HttpCode(200)
  simplify(@Body() body: SimplifyRequestBody): Promise<SimplificationResponse> {
    if (typeof body?.text !== 'string') {
      throw new BadRequestException(
        'Envie o texto do documento no campo "text".',
      );
    }
    return this.simplifyText.execute(body.text);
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
  ): Promise<SimplificationResponse> {
    if (file === undefined) {
      throw new BadRequestException(
        'Envie o arquivo do documento no campo "file".',
      );
    }
    return this.simplifyDocument.execute({
      fileName: file.originalname,
      content: file.buffer,
    });
  }
}
