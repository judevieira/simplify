import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { AskClarificationUseCase } from '../application/clarification/ask-clarification.use-case';
import { ClarificationView } from '../application/clarification/clarification-view';
import { ListClarificationsUseCase } from '../application/clarification/list-clarifications.use-case';
import { CurrentUserId } from './auth/current-user-id.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { DomainErrorFilter } from './domain-error.filter';

interface QuestionRequestBody {
  question?: unknown;
}

@Controller('conversas/:id/perguntas')
@UseGuards(JwtAuthGuard)
@UseFilters(DomainErrorFilter)
export class ClarificationController {
  constructor(
    private readonly askClarification: AskClarificationUseCase,
    private readonly listClarifications: ListClarificationsUseCase,
  ) {}

  @Post()
  ask(
    @CurrentUserId() userId: string,
    @Param('id') conversationId: string,
    @Body() body: QuestionRequestBody,
  ): Promise<ClarificationView> {
    if (typeof body?.question !== 'string') {
      throw new BadRequestException('Envie a pergunta no campo "question".');
    }
    return this.askClarification.execute(userId, conversationId, body.question);
  }

  @Get()
  list(
    @CurrentUserId() userId: string,
    @Param('id') conversationId: string,
  ): Promise<ClarificationView[]> {
    return this.listClarifications.execute(userId, conversationId);
  }
}
