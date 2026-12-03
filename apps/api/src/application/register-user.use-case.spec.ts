import { EmailAlreadyInUseError } from '../domain/user/email-already-in-use.error';
import { InvalidRegistrationError } from '../domain/user/invalid-registration.error';
import { PasswordHasher } from '../domain/user/password-hasher';
import { NewUser, User } from '../domain/user/user';
import { UserRepository } from '../domain/user/user.repository';
import {
  RegisterUserCommand,
  RegisterUserUseCase,
} from './register-user.use-case';

class InMemoryUserRepository extends UserRepository {
  readonly users: User[] = [];

  findByEmail(email: string): Promise<User | null> {
    return Promise.resolve(this.users.find((u) => u.email === email) ?? null);
  }

  create(user: NewUser): Promise<User> {
    const created: User = {
      id: `user-${this.users.length + 1}`,
      ...user,
      createdAt: new Date('2026-12-01T12:00:00Z'),
    };
    this.users.push(created);
    return Promise.resolve(created);
  }

  findById(): Promise<User | null> {
    return Promise.reject(new Error('não usado no cadastro'));
  }

  deleteById(): Promise<void> {
    return Promise.reject(new Error('não usado no cadastro'));
  }
}

class FakePasswordHasher extends PasswordHasher {
  hash(password: string): Promise<string> {
    return Promise.resolve(`hash:${password}`);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `hash:${password}`);
  }
}

const VALID_COMMAND: RegisterUserCommand = {
  name: 'Maria',
  email: 'maria@email.com',
  password: 'senha123',
  acceptedTerms: true,
};

describe('RegisterUserUseCase', () => {
  let repository: InMemoryUserRepository;
  let useCase: RegisterUserUseCase;

  beforeEach(() => {
    repository = new InMemoryUserRepository();
    useCase = new RegisterUserUseCase(repository, new FakePasswordHasher());
  });

  it('grava a senha em hash, e não a senha original', async () => {
    await useCase.execute(VALID_COMMAND);

    expect(repository.users).toHaveLength(1);
    expect(repository.users[0].passwordHash).toBe('hash:senha123');
  });

  it('grava o nome e o e-mail normalizados', async () => {
    await useCase.execute({
      ...VALID_COMMAND,
      name: '  Maria ',
      email: ' Maria@Email.COM ',
    });

    expect(repository.users[0].name).toBe('Maria');
    expect(repository.users[0].email).toBe('maria@email.com');
  });

  it('não devolve o passwordHash na resposta', async () => {
    const result = await useCase.execute(VALID_COMMAND);

    expect(result).toEqual({
      id: 'user-1',
      name: 'Maria',
      email: 'maria@email.com',
      createdAt: new Date('2026-12-01T12:00:00Z'),
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('recusa e-mail já cadastrado, mesmo com maiúsculas diferentes', async () => {
    await useCase.execute(VALID_COMMAND);

    await expect(
      useCase.execute({
        ...VALID_COMMAND,
        name: 'Outra Maria',
        email: 'MARIA@email.com',
      }),
    ).rejects.toThrow(EmailAlreadyInUseError);
    expect(repository.users).toHaveLength(1);
  });

  it('recusa senha fraca sem gravar nada', async () => {
    await expect(
      useCase.execute({ ...VALID_COMMAND, password: 'fraca' }),
    ).rejects.toThrow(InvalidRegistrationError);
    expect(repository.users).toHaveLength(0);
  });

  it('recusa cadastro sem aceite dos termos, sem gravar nada', async () => {
    await expect(
      useCase.execute({ ...VALID_COMMAND, acceptedTerms: false }),
    ).rejects.toThrow(
      'Você precisa aceitar os Termos de Uso para criar a conta.',
    );
    expect(repository.users).toHaveLength(0);
  });

  it('grava a data do aceite dos termos no momento do cadastro', async () => {
    const before = new Date();
    await useCase.execute(VALID_COMMAND);
    const after = new Date();

    const acceptedAt = repository.users[0].termsAcceptedAt;
    expect(acceptedAt).toBeInstanceOf(Date);
    expect(acceptedAt!.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(acceptedAt!.getTime()).toBeLessThanOrEqual(after.getTime());
  });
});
