import { Injectable } from '@nestjs/common';
import { TokenService } from '../domain/auth/token-service';
import { Email } from '../domain/user/email';
import { InvalidCredentialsError } from '../domain/user/invalid-credentials.error';
import { PasswordHasher } from '../domain/user/password-hasher';
import { UserRepository } from '../domain/user/user.repository';

export interface LoginCommand {
  email: string;
  password: string;
}

export interface LoginResult {
  accessToken: string;
  user: { id: string; name: string; email: string };
}

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(command: LoginCommand): Promise<LoginResult> {
    const user = await this.users.findByEmail(Email.normalize(command.email));
    if (user === null) {
      throw new InvalidCredentialsError();
    }

    const valid = await this.hasher.verify(command.password, user.passwordHash);
    if (!valid) {
      throw new InvalidCredentialsError();
    }

    const accessToken = await this.tokens.issue(user.id);
    return {
      accessToken,
      user: { id: user.id, name: user.name, email: user.email },
    };
  }
}
