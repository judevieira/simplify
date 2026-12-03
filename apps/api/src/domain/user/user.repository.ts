import { NewUser, User } from './user';

export abstract class UserRepository {
  abstract findByEmail(email: string): Promise<User | null>;
  abstract findById(id: string): Promise<User | null>;
  abstract create(user: NewUser): Promise<User>;
  abstract deleteById(id: string): Promise<void>;
}
