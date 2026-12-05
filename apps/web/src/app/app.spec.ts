import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { fakeLogin } from '../testing/fake-login';
import { apiError, FakeHistoryApi, FakeSimplifyApi } from '../testing/fakes';
import { App } from './app';
import { routes } from './app.routes';
import { AuthApi } from './core/auth-api';
import { HistoryApi } from './core/history-api';
import { Session } from './core/session';
import { SimplifyApi } from './core/simplify-api';

describe('App', () => {
  let history: FakeHistoryApi;
  let deleteAccount: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    localStorage.clear();
    history = new FakeHistoryApi();
    history.conversationList = [
      { id: 'c1', title: 'Contrato de locação', createdAt: '2026-12-01', updatedAt: '2026-12-01' },
      { id: 'c2', title: 'Notificação de despejo', createdAt: '2026-12-02', updatedAt: '2026-12-03' },
    ];
    deleteAccount = vi.fn().mockResolvedValue(undefined);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        { provide: HistoryApi, useValue: history },
        { provide: SimplifyApi, useValue: new FakeSimplifyApi() },
        { provide: AuthApi, useValue: { deleteAccount } },
      ],
    }).compileComponents();
  });

  async function render() {
    const fixture = TestBed.createComponent(App);
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };
    await settle();
    return { fixture, page: fixture.nativeElement as HTMLElement, settle };
  }

  function button(page: HTMLElement, text: string): HTMLButtonElement {
    return [...page.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => item.textContent?.trim() === text,
    )!;
  }

  it('abre no chat com a pergunta de boas-vindas', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toContain('Qual documento vamos traduzir hoje?');
  });

  it('sem login, o menu convida a criar uma conta e não mostra perfil', async () => {
    const { page } = await render();
    expect(page.querySelector('.signup-card')?.textContent).toContain('Crie uma conta');
    expect(page.querySelector('.profile')).toBeNull();
  });

  it('com login, o menu lista as conversas (mais recente primeiro) e o perfil no fim', async () => {
    TestBed.inject(Session).start(fakeLogin());
    const { page } = await render();
    expect(page.querySelector('.signup-card')).toBeNull();
    const titles = [...page.querySelectorAll('.conversation-list a')].map((a) => a.textContent?.trim());
    expect(titles).toEqual(['Notificação de despejo', 'Contrato de locação']);
    expect(page.querySelector('.conversation-list a')?.getAttribute('href')).toBe('/c/c2');
    expect(page.querySelector('.avatar')?.textContent?.trim()).toBe('A');
  });

  it('sair pelo perfil encerra a sessão e volta a mostrar o convite', async () => {
    TestBed.inject(Session).start(fakeLogin());
    const { page, settle } = await render();

    page.querySelector<HTMLButtonElement>('.profile-button')!.click();
    await settle();
    button(page, 'Sair').click();
    await settle();

    expect(TestBed.inject(Session).isLoggedIn()).toBe(false);
    expect(page.querySelector('.signup-card')).toBeTruthy();
    expect(page.querySelector('.conversation-list')).toBeNull();
  });

  it('excluir conta pede a senha, apaga e desloga (RF-15)', async () => {
    TestBed.inject(Session).start(fakeLogin());
    const { page, settle } = await render();

    page.querySelector<HTMLButtonElement>('.profile-button')!.click();
    await settle();
    button(page, 'Excluir conta').click();
    await settle();

    const dialog = page.querySelector('app-delete-account-dialog')!;
    const confirm = dialog.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(confirm.disabled).toBe(true);

    const password = dialog.querySelector<HTMLInputElement>('#delete-password')!;
    password.value = 'senha123';
    password.dispatchEvent(new Event('input'));
    await settle();
    dialog.querySelector('form')!.dispatchEvent(new Event('submit'));
    await settle();

    expect(deleteAccount).toHaveBeenCalledWith('senha123');
    expect(TestBed.inject(Session).isLoggedIn()).toBe(false);
    expect(page.querySelector('app-delete-account-dialog')).toBeNull();
    expect(page.querySelector('.deleted-note')?.textContent).toContain('foram excluídos');
  });

  it('senha errada na exclusão mostra o erro e mantém a conta', async () => {
    deleteAccount.mockRejectedValue(apiError(403, 'INCORRECT_PASSWORD', 'Senha incorreta.'));
    TestBed.inject(Session).start(fakeLogin());
    const { page, settle } = await render();

    page.querySelector<HTMLButtonElement>('.profile-button')!.click();
    await settle();
    button(page, 'Excluir conta').click();
    await settle();
    const password = page.querySelector<HTMLInputElement>('#delete-password')!;
    password.value = 'errada';
    password.dispatchEvent(new Event('input'));
    await settle();
    page.querySelector('app-delete-account-dialog form')!.dispatchEvent(new Event('submit'));
    await settle();

    expect(page.querySelector('app-delete-account-dialog [role="alert"]')?.textContent).toContain('Senha incorreta');
    expect(TestBed.inject(Session).isLoggedIn()).toBe(true);
  });

  it('logado, a tela de entrar volta para o chat', async () => {
    TestBed.inject(Session).start(fakeLogin());
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/entrar');
    expect(router.url).toBe('/');
  });

  it('o botão de hambúrguer abre o menu', async () => {
    const { page, settle } = await render();
    page.querySelector<HTMLButtonElement>('[aria-label="Abrir menu"]')!.click();
    await settle();
    expect(page.querySelector('.shell')?.classList).toContain('menu-open');
  });
});
