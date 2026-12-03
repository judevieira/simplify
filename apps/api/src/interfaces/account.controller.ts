import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  HttpCode,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { DeleteAccountUseCase } from '../application/delete-account.use-case';
import { CurrentUserId } from './auth/current-user-id.decorator';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { DomainErrorFilter } from './domain-error.filter';

interface DeleteAccountRequestBody {
  password?: unknown;
}

@Controller('conta')
@UseGuards(JwtAuthGuard)
@UseFilters(DomainErrorFilter)
export class AccountController {
  constructor(private readonly deleteAccount: DeleteAccountUseCase) {}

  @Delete()
  @HttpCode(204)
  async delete(
    @CurrentUserId() userId: string,
    @Body() body: DeleteAccountRequestBody,
  ): Promise<void> {
    if (typeof body?.password !== 'string') {
      throw new BadRequestException(
        'Confirme a exclusão enviando sua senha no campo "password".',
      );
    }
    await this.deleteAccount.execute(userId, body.password);
  }
}
