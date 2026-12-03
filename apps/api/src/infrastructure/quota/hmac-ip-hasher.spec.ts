import { ConfigService } from '@nestjs/config';
import { HmacIpHasher } from './hmac-ip-hasher';

function hasherWith(secret: string): HmacIpHasher {
  return new HmacIpHasher(new ConfigService({ IP_HASH_SECRET: secret }));
}

describe('HmacIpHasher', () => {
  it('o mesmo IP gera sempre o mesmo hash, sem conter o IP', () => {
    const hasher = hasherWith('segredo');

    expect(hasher.hash('1.2.3.4')).toBe(hasher.hash('1.2.3.4'));
    expect(hasher.hash('1.2.3.4')).not.toContain('1.2.3.4');
  });

  it('sem o segredo certo, o hash é outro (não dá para montar uma tabela de IPs)', () => {
    expect(hasherWith('segredo').hash('1.2.3.4')).not.toBe(
      hasherWith('outro').hash('1.2.3.4'),
    );
  });
});
