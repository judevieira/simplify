import { Injectable } from '@nestjs/common';
import { EmailAlreadyInUseError } from '../domain/user/email-already-in-use.error';
import { PasswordHasher } from '../domain/user/password-hasher';
import { RegistrationRules } from '../domain/user/registration-rules';
import { UserRepository } from '../domain/user/user.repository';

export interface RegisterUserCommand {
  name: string;
  email: string;
  password: string;
  acceptedTerms: boolean;
}

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

@Injectable()
export class RegisterUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(command: RegisterUserCommand): Promise<RegisteredUser> {
    const name = RegistrationRules.normalizeName(command.name);
    const email = RegistrationRules.normalizeEmail(command.email);
    RegistrationRules.checkPassword(command.password);
    RegistrationRules.checkTermsAccepted(command.acceptedTerms);

    if ((await this.users.findByEmail(email)) !== null) {
      throw new EmailAlreadyInUseError();
    }

    const passwordHash = await this.hasher.hash(command.password);
    const user = await this.users.create({
      name,
      email,
      passwordHash,
      termsAcceptedAt: new Date(),
    });
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    };
  }
}
