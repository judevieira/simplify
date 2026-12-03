import { IncorrectPasswordError } from '../domain/user/incorrect-password.error';
import { FakePasswordHasher, InMemoryUsers } from '../testing/fakes';
import { DeleteAccountUseCase } from './delete-account.use-case';

describe('DeleteAccountUseCase', () => {
  let users: InMemoryUsers;
  let useCase: DeleteAccountUseCase;

  beforeEach(() => {
    users = new InMemoryUsers();
    users.add('maria', 'senha1234');
    users.add('joao', 'outra5678');
    useCase = new DeleteAccountUseCase(users, new FakePasswordHasher());
  });

  it('com a senha certa, apaga só a conta da pessoa', async () => {
    await useCase.execute('maria', 'senha1234');

    expect(users.items.map((u) => u.id)).toEqual(['joao']);
  });

  it('com a senha errada, não apaga nada', async () => {
    await expect(useCase.execute('maria', 'chute123')).rejects.toThrow(
      IncorrectPasswordError,
    );
    expect(users.items).toHaveLength(2);
  });

  it('não aceita a senha de outra pessoa', async () => {
    await expect(useCase.execute('maria', 'outra5678')).rejects.toThrow(
      IncorrectPasswordError,
    );
    expect(users.items).toHaveLength(2);
  });
});
