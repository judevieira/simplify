import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConsumeAnonymousQuotaUseCase } from '../../application/consume-anonymous-quota.use-case';
import { AuthenticatedRequest } from './jwt-auth.guard';

/** Deve vir depois do OptionalJwtAuthGuard, que preenche o userId. */
@Injectable()
export class AnonymousQuotaGuard implements CanActivate {
  constructor(private readonly quota: ConsumeAnonymousQuotaUseCase) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (request.userId === undefined) {
      await this.quota.execute(request.ip ?? 'desconhecido');
    }
    return true;
  }
}
