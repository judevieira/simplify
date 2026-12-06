import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ConversationView } from '../application/conversation/conversation-view';
import { CreateConversationUseCase } from '../application/conversation/create-conversation.use-case';
import { DeleteConversationUseCase } from '../application/conversation/delete-conversation.use-case';
import { ListConversationsUseCase } from '../application/conversation/list-conversations.use-case';
import { RenameConversationUseCase } from '../application/conversation/rename-conversation.use-case';
import { CurrentUserId } from './auth/current-user-id.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { DomainErrorFilter } from './domain-error.filter';

interface TitleRequestBody {
  title?: unknown;
}

@Controller('conversas')
@UseGuards(JwtAuthGuard)
@UseFilters(DomainErrorFilter)
export class ConversationController {
  constructor(
    private readonly createConversation: CreateConversationUseCase,
    private readonly listConversations: ListConversationsUseCase,
    private readonly renameConversation: RenameConversationUseCase,
    private readonly deleteConversation: DeleteConversationUseCase,
  ) {}

  @Post()
  @HttpCode(201)
  create(
    @CurrentUserId() userId: string,
    @Body() body: TitleRequestBody,
  ): Promise<ConversationView> {
    return this.createConversation.execute(userId, this.titleFrom(body));
  }

  @Get()
  list(@CurrentUserId() userId: string): Promise<ConversationView[]> {
    return this.listConversations.execute(userId);
  }

  @Patch(':id')
  rename(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() body: TitleRequestBody,
  ): Promise<ConversationView> {
    return this.renameConversation.execute(userId, id, this.titleFrom(body));
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.deleteConversation.execute(userId, id);
  }

  private titleFrom(body: TitleRequestBody): string {
    if (typeof body?.title !== 'string') {
      throw new BadRequestException(
        'Envie o nome da conversa no campo "title".',
      );
    }
    return body.title;
  }
}
