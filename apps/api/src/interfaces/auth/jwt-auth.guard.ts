import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { TokenService } from '../../domain/auth/token-service';
import { UserRepository } from '../../domain/user/user.repository';

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly tokens: TokenService,
    private readonly users: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearer(request.headers.authorization);
    const userId = token === null ? null : await this.tokens.verify(token);
    if (userId === null || (await this.users.findById(userId)) === null) {
      throw new UnauthorizedException('Faça login para continuar.');
    }
    request.userId = userId;
    return true;
  }

  private extractBearer(header: string | undefined): string | null {
    const [scheme, token] = (header ?? '').split(' ');
    return scheme === 'Bearer' && token ? token : null;
  }
}
