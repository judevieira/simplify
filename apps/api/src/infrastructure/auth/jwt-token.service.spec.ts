import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from './jwt-token.service';

describe('JwtTokenService', () => {
  const jwt = new JwtService({
    secret: 'segredo-de-teste',
    signOptions: { expiresIn: '1d' },
  });
  const tokens = new JwtTokenService(jwt);

  it('um token emitido devolve o id do usuário', async () => {
    const token = await tokens.issue('user-1');

    await expect(tokens.verify(token)).resolves.toBe('user-1');
  });

  it('token assinado com outro segredo é recusado', async () => {
    const forged = await new JwtService({ secret: 'outro-segredo' }).signAsync({
      sub: 'user-1',
    });

    await expect(tokens.verify(forged)).resolves.toBeNull();
  });

  it('token vencido é recusado', async () => {
    const expired = await jwt.signAsync({ sub: 'user-1' }, { expiresIn: -10 });

    await expect(tokens.verify(expired)).resolves.toBeNull();
  });

  it('texto que não é token é recusado', async () => {
    await expect(tokens.verify('nao-e-um-token')).resolves.toBeNull();
  });
});
