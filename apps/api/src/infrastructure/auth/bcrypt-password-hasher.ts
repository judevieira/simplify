import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { PasswordHasher } from '../../domain/user/password-hasher';

const COST = 12;

@Injectable()
export class BcryptPasswordHasher extends PasswordHasher {
  hash(password: string): Promise<string> {
    return hash(password, COST);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return compare(password, hash);
  }
}
