import { TokenService } from '../domain/auth/token-service';
import { InvalidCredentialsError } from '../domain/user/invalid-credentials.error';
import { PasswordHasher } from '../domain/user/password-hasher';
import { User } from '../domain/user/user';
import { UserRepository } from '../domain/user/user.repository';
import { LoginUseCase } from './login.use-case';

const MARIA: User = {
  id: 'user-1',
  name: 'Maria',
  email: 'maria@email.com',
  passwordHash: 'hash:senha123',
  termsAcceptedAt: null,
  createdAt: new Date('2026-12-01T12:00:00Z'),
};

class InMemoryUserRepository extends UserRepository {
  constructor(private readonly users: User[]) {
    super();
  }

  findByEmail(email: string): Promise<User | null> {
    return Promise.resolve(this.users.find((u) => u.email === email) ?? null);
  }

  create(): Promise<User> {
    return Promise.reject(new Error('não usado no login'));
  }

  findById(): Promise<User | null> {
    return Promise.reject(new Error('não usado no login'));
  }

  deleteById(): Promise<void> {
    return Promise.reject(new Error('não usado no login'));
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

class FakeTokenService extends TokenService {
  issue(userId: string): Promise<string> {
    return Promise.resolve(`token:${userId}`);
  }

  verify(): Promise<string | null> {
    return Promise.resolve(null);
  }
}

describe('LoginUseCase', () => {
  let useCase: LoginUseCase;

  beforeEach(() => {
    useCase = new LoginUseCase(
      new InMemoryUserRepository([MARIA]),
      new FakePasswordHasher(),
      new FakeTokenService(),
    );
  });

  it('com e-mail e senha certos, devolve o token e os dados públicos', async () => {
    const result = await useCase.execute({
      email: 'maria@email.com',
      password: 'senha123',
    });

    expect(result).toEqual({
      accessToken: 'token:user-1',
      user: { id: 'user-1', name: 'Maria', email: 'maria@email.com' },
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('aceita o e-mail com maiúsculas e espaços', async () => {
    const result = await useCase.execute({
      email: '  MARIA@Email.com ',
      password: 'senha123',
    });

    expect(result.accessToken).toBe('token:user-1');
  });

  it('recusa senha errada', async () => {
    await expect(
      useCase.execute({ email: 'maria@email.com', password: 'errada123' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });

  it('recusa e-mail inexistente com a mesma mensagem da senha errada', async () => {
    const wrongPassword = useCase.execute({
      email: 'maria@email.com',
      password: 'errada123',
    });
    const unknownEmail = useCase.execute({
      email: 'ninguem@email.com',
      password: 'senha123',
    });

    await expect(wrongPassword).rejects.toThrow('E-mail ou senha incorretos.');
    await expect(unknownEmail).rejects.toThrow('E-mail ou senha incorretos.');
  });
});
