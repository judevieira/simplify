import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { AIEngineUnavailableError } from '../domain/ai/ai-engine-unavailable.error';
import { NonLegalContentError } from '../domain/validation/non-legal-content.error';
import { UnreadableInputError } from '../domain/validation/unreadable-input.error';

export const AI_UNAVAILABLE_MESSAGE =
  'O serviço de simplificação está temporariamente indisponível. Tente novamente em alguns minutos.';

type DomainError =
  UnreadableInputError | NonLegalContentError | AIEngineUnavailableError;

@Catch(UnreadableInputError, NonLegalContentError, AIEngineUnavailableError)
export class DomainErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainErrorFilter.name);

  catch(error: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (error instanceof AIEngineUnavailableError) {
      this.logger.error(error.message);
      response.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        error: 'AI_UNAVAILABLE',
        message: AI_UNAVAILABLE_MESSAGE,
      });
      return;
    }

    const code =
      error instanceof UnreadableInputError ? 'UNREADABLE_INPUT' : 'NOT_LEGAL';
    response.status(HttpStatus.UNPROCESSABLE_ENTITY).json({
      statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      error: code,
      message: error.message,
    });
  }
}
