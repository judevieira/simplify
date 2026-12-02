import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  UseFilters,
} from '@nestjs/common';
import { LoginResult, LoginUseCase } from '../application/login.use-case';
import {
  RegisteredUser,
  RegisterUserUseCase,
} from '../application/register-user.use-case';
import { DomainErrorFilter } from './domain-error.filter';

interface RegisterRequestBody {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  acceptedTerms?: unknown;
}

interface LoginRequestBody {
  email?: unknown;
  password?: unknown;
}

@Controller('auth')
@UseFilters(DomainErrorFilter)
export class AuthController {
  constructor(
    private readonly registerUser: RegisterUserUseCase,
    private readonly loginUser: LoginUseCase,
  ) {}

  @Post('cadastro')
  @HttpCode(201)
  register(@Body() body: RegisterRequestBody): Promise<RegisteredUser> {
    if (
      typeof body?.name !== 'string' ||
      typeof body?.email !== 'string' ||
      typeof body?.password !== 'string' ||
      typeof body?.acceptedTerms !== 'boolean'
    ) {
      throw new BadRequestException(
        'Envie os campos "name", "email", "password" e "acceptedTerms".',
      );
    }
    return this.registerUser.execute({
      name: body.name,
      email: body.email,
      password: body.password,
      acceptedTerms: body.acceptedTerms,
    });
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() body: LoginRequestBody): Promise<LoginResult> {
    if (typeof body?.email !== 'string' || typeof body?.password !== 'string') {
      throw new BadRequestException('Envie os campos "email" e "password".');
    }
    return this.loginUser.execute({
      email: body.email,
      password: body.password,
    });
  }
}
