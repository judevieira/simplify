import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Response } from 'express';
import { AIEngineUnavailableError } from '../domain/ai/ai-engine-unavailable.error';
import { EmptyConversationError } from '../domain/clarification/empty-conversation.error';
import { InvalidQuestionError } from '../domain/clarification/invalid-question.error';
import { ConversationNotFoundError } from '../domain/conversation/conversation-not-found.error';
import { InvalidConversationTitleError } from '../domain/conversation/invalid-conversation-title.error';
import { DocumentNotFoundError } from '../domain/document/document-not-found.error';
import { FileTooLargeError } from '../domain/document/file-too-large.error';
import { TextExtractionError } from '../domain/document/text-extraction.error';
import { TooManyScannedPagesError } from '../domain/document/too-many-scanned-pages.error';
import { UnsupportedFormatError } from '../domain/document/unsupported-format.error';
import { DailyLimitReachedError } from '../domain/quota/daily-limit-reached.error';
import { EmailAlreadyInUseError } from '../domain/user/email-already-in-use.error';
import { IncorrectPasswordError } from '../domain/user/incorrect-password.error';
import { InvalidCredentialsError } from '../domain/user/invalid-credentials.error';
import { InvalidRegistrationError } from '../domain/user/invalid-registration.error';
import { NonLegalContentError } from '../domain/validation/non-legal-content.error';
import { UnreadableInputError } from '../domain/validation/unreadable-input.error';

export const AI_UNAVAILABLE_MESSAGE =
  'O serviço de simplificação está temporariamente indisponível. Tente novamente em alguns minutos.';

type ErrorClass = new (...args: never[]) => Error;

interface ErrorResponse {
  errorClass: ErrorClass;
  status: HttpStatus;
  code: string;
}

const ERROR_RESPONSES: ErrorResponse[] = [
  {
    errorClass: UnreadableInputError,
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    code: 'UNREADABLE_INPUT',
  },
  {
    errorClass: NonLegalContentError,
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    code: 'NOT_LEGAL',
  },
  {
    errorClass: TextExtractionError,
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    code: 'UNREADABLE_FILE',
  },
  {
    errorClass: TooManyScannedPagesError,
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    code: 'TOO_MANY_PAGES',
  },
  {
    errorClass: UnsupportedFormatError,
    status: HttpStatus.UNSUPPORTED_MEDIA_TYPE,
    code: 'UNSUPPORTED_FORMAT',
  },
  {
    errorClass: FileTooLargeError,
    status: HttpStatus.PAYLOAD_TOO_LARGE,
    code: 'FILE_TOO_LARGE',
  },
  {
    errorClass: InvalidRegistrationError,
    status: HttpStatus.BAD_REQUEST,
    code: 'INVALID_REGISTRATION',
  },
  {
    errorClass: EmailAlreadyInUseError,
    status: HttpStatus.CONFLICT,
    code: 'EMAIL_IN_USE',
  },
  {
    errorClass: InvalidCredentialsError,
    status: HttpStatus.UNAUTHORIZED,
    code: 'INVALID_CREDENTIALS',
  },
  {
    errorClass: InvalidConversationTitleError,
    status: HttpStatus.BAD_REQUEST,
    code: 'INVALID_TITLE',
  },
  {
    errorClass: ConversationNotFoundError,
    status: HttpStatus.NOT_FOUND,
    code: 'CONVERSATION_NOT_FOUND',
  },
  {
    errorClass: DocumentNotFoundError,
    status: HttpStatus.NOT_FOUND,
    code: 'DOCUMENT_NOT_FOUND',
  },
  {
    errorClass: IncorrectPasswordError,
    status: HttpStatus.FORBIDDEN,
    code: 'INCORRECT_PASSWORD',
  },
  {
    errorClass: DailyLimitReachedError,
    status: HttpStatus.TOO_MANY_REQUESTS,
    code: 'DAILY_LIMIT_REACHED',
  },
  {
    errorClass: InvalidQuestionError,
    status: HttpStatus.BAD_REQUEST,
    code: 'INVALID_QUESTION',
  },
  {
    errorClass: EmptyConversationError,
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    code: 'EMPTY_CONVERSATION',
  },
];

@Catch(
  ...ERROR_RESPONSES.map((entry) => entry.errorClass),
  AIEngineUnavailableError,
  PayloadTooLargeException,
)
export class DomainErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainErrorFilter.name);

  catch(error: Error, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (error instanceof AIEngineUnavailableError) {
      this.logger.error(error.message);
      this.send(
        response,
        HttpStatus.SERVICE_UNAVAILABLE,
        'AI_UNAVAILABLE',
        AI_UNAVAILABLE_MESSAGE,
      );
      return;
    }

    if (error instanceof PayloadTooLargeException) {
      this.send(
        response,
        HttpStatus.PAYLOAD_TOO_LARGE,
        'FILE_TOO_LARGE',
        new FileTooLargeError().message,
      );
      return;
    }

    const known = ERROR_RESPONSES.find(
      (entry) => error instanceof entry.errorClass,
    );
    if (known === undefined) {
      throw error;
    }
    this.send(response, known.status, known.code, error.message);
  }

  private send(
    response: Response,
    status: HttpStatus,
    code: string,
    message: string,
  ): void {
    response.status(status).json({ statusCode: status, error: code, message });
  }
}
