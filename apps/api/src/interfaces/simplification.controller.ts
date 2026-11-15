import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  UseFilters,
} from '@nestjs/common';
import { SimplificationResponse } from '@simplify/shared';
import { SimplifyTextUseCase } from '../application/simplify-text.use-case';
import { DomainErrorFilter } from './domain-error.filter';

interface SimplifyRequestBody {
  text?: unknown;
}

@Controller('simplificacoes')
@UseFilters(DomainErrorFilter)
export class SimplificationController {
  constructor(private readonly simplifyText: SimplifyTextUseCase) {}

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
}
