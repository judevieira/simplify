import { fakeLogin } from '../../testing/fake-login';
import { Session } from './session';

describe('Session', () => {
  beforeEach(() => localStorage.clear());

  it('começa deslogada', () => {
    const session = new Session();
    expect(session.isLoggedIn()).toBe(false);
    expect(session.token()).toBeNull();
  });

  it('continua logada depois de recarregar a página', () => {
    const login = fakeLogin();
    new Session().start(login);

    const reloaded = new Session();
    expect(reloaded.user()?.name).toBe('Ana Souza');
    expect(reloaded.token()).toBe(login.accessToken);
  });

  it('descarta a sessão guardada se o token venceu', () => {
    new Session().start(fakeLogin(-60));

    const reloaded = new Session();
    expect(reloaded.isLoggedIn()).toBe(false);
    expect(localStorage.length).toBe(0);
  });

  it('descarta a sessão guardada se estiver corrompida', () => {
    localStorage.setItem('simplify.session', '{não é json');
    expect(new Session().isLoggedIn()).toBe(false);
  });

  it('sair apaga a sessão do navegador', () => {
    const session = new Session();
    session.start(fakeLogin());
    session.logout();

    expect(session.isLoggedIn()).toBe(false);
    expect(new Session().isLoggedIn()).toBe(false);
  });
});
