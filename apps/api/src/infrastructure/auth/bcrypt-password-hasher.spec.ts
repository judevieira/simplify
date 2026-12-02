import { BcryptPasswordHasher } from './bcrypt-password-hasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher();

  it('não guarda a senha original dentro do hash', async () => {
    const hashed = await hasher.hash('senha123');

    expect(hashed).not.toContain('senha123');
    expect(hashed).toMatch(/^\$2[aby]\$12\$/);
  });

  it('gera hashes diferentes para a mesma senha (salt aleatório)', async () => {
    const first = await hasher.hash('senha123');
    const second = await hasher.hash('senha123');

    expect(first).not.toBe(second);
  });

  it('verify aceita a senha certa e recusa a errada', async () => {
    const hashed = await hasher.hash('senha123');

    await expect(hasher.verify('senha123', hashed)).resolves.toBe(true);
    await expect(hasher.verify('senha124', hashed)).resolves.toBe(false);
  });
});
