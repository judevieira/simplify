import { LoginResponse } from '@simplify/shared';

/** Token no formato JWT (cabeçalho.dados.assinatura), vencendo daqui a N segundos. */
export function fakeToken(expiresInSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `header.${btoa(JSON.stringify({ sub: 'user-1', exp }))}.signature`;
}

export function fakeLogin(expiresInSeconds = 3600): LoginResponse {
  return {
    accessToken: fakeToken(expiresInSeconds),
    user: { id: 'user-1', name: 'Ana Souza', email: 'ana@exemplo.com' },
  };
}
