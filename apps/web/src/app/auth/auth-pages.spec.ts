import { HttpErrorResponse } from '@angular/common/http';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { LoginResponse } from '@simplify/shared';
import { fakeLogin } from '../../testing/fake-login';
import { AuthApi, RegisterData } from '../core/auth-api';
import { Session } from '../core/session';
import { LoginPage } from './login-page';
import { RegisterPage } from './register-page';

/** AuthApi falsa: guarda o que recebeu e responde o que o teste mandar. */
class FakeAuthApi {
  registered: RegisterData[] = [];
  logins: { email: string; password: string }[] = [];
  registerError: unknown = null;
  loginResult: LoginResponse | HttpErrorResponse = fakeLogin();

  async register(data: RegisterData): Promise<void> {
    this.registered.push(data);
    if (this.registerError !== null) {
      throw this.registerError;
    }
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    this.logins.push({ email, password });
    if (this.loginResult instanceof HttpErrorResponse) {
      throw this.loginResult;
    }
    return this.loginResult;
  }
}

function apiError(status: number, message: string): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: { statusCode: status, error: 'X', message } });
}

describe('telas de login e cadastro', () => {
  let api: FakeAuthApi;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    localStorage.clear();
    api = new FakeAuthApi();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthApi, useValue: api }],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  async function render(component: Type<unknown>) {
    const fixture = TestBed.createComponent(component);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    const type = (selector: string, value: string) => {
      const input = page.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
      page.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { page, type, submit };
  }

  describe('entrar', () => {
    it('com e-mail e senha certos, guarda a sessão e vai para o chat', async () => {
      const { type, submit } = await render(LoginPage);
      type('#login-email', 'ana@exemplo.com');
      type('#login-password', 'senha123');
      await submit();

      expect(api.logins).toEqual([{ email: 'ana@exemplo.com', password: 'senha123' }]);
      expect(TestBed.inject(Session).user()?.name).toBe('Ana Souza');
      expect(navigate).toHaveBeenCalledWith('/');
    });

    it('mostra a mensagem da API quando a senha está errada', async () => {
      api.loginResult = apiError(401, 'E-mail ou senha incorretos.');
      const { page, type, submit } = await render(LoginPage);
      type('#login-email', 'ana@exemplo.com');
      type('#login-password', 'errada1');
      await submit();

      expect(page.querySelector('[role="alert"]')?.textContent).toContain('E-mail ou senha incorretos.');
      expect(TestBed.inject(Session).isLoggedIn()).toBe(false);
    });

    it('campos vazios não chamam a API', async () => {
      const { page, submit } = await render(LoginPage);
      await submit();

      expect(api.logins).toHaveLength(0);
      expect(page.querySelectorAll('.field-error')).toHaveLength(2);
    });
  });

  describe('criar conta', () => {
    async function fillValidForm() {
      const screen = await render(RegisterPage);
      screen.type('#register-name', '  Ana Souza ');
      screen.type('#register-email', 'ana@exemplo.com');
      screen.type('#register-password', 'senha123');
      screen.page.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
      return screen;
    }

    it('cria a conta, entra com ela e vai para o chat', async () => {
      const { submit } = await fillValidForm();
      await submit();

      expect(api.registered).toEqual([
        { name: 'Ana Souza', email: 'ana@exemplo.com', password: 'senha123', acceptedTerms: true },
      ]);
      expect(api.logins).toEqual([{ email: 'ana@exemplo.com', password: 'senha123' }]);
      expect(TestBed.inject(Session).isLoggedIn()).toBe(true);
      expect(navigate).toHaveBeenCalledWith('/');
    });

    it('sem aceitar os termos, não envia', async () => {
      const { page, submit } = await fillValidForm();
      page.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
      await submit();

      expect(api.registered).toHaveLength(0);
      expect(page.textContent).toContain('é preciso aceitar os Termos de Uso');
    });

    it('senha fraca não é enviada', async () => {
      const { type, page, submit } = await fillValidForm();
      type('#register-password', 'somenteletras');
      await submit();

      expect(api.registered).toHaveLength(0);
      expect(page.querySelector('.field-error')?.textContent).toContain('letras e números');
    });

    it('e-mail já usado mostra a mensagem da API', async () => {
      api.registerError = apiError(409, 'Este e-mail já está em uso. Tente fazer login.');
      const { page, submit } = await fillValidForm();
      await submit();

      expect(page.querySelector('[role="alert"]')?.textContent).toContain('Este e-mail já está em uso');
      expect(api.logins).toHaveLength(0);
    });
  });
});
