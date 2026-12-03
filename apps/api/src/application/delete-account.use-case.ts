import { Injectable } from '@nestjs/common';
import { IncorrectPasswordError } from '../domain/user/incorrect-password.error';
import { PasswordHasher } from '../domain/user/password-hasher';
import { UserRepository } from '../domain/user/user.repository';

@Injectable()
export class DeleteAccountUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(userId: string, password: string): Promise<void> {
    const user = await this.users.findById(userId);
    const valid =
      user !== null && (await this.hasher.verify(password, user.passwordHash));
    if (!valid) {
      throw new IncorrectPasswordError();
    }
    await this.users.deleteById(userId);
  }
}
