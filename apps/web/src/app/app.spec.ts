import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { fakeLogin } from '../testing/fake-login';
import { SimplifyResponse } from './core/simplify-api';
import {
  apiError,
  deferred,
  FakeHistoryApi,
  FakeSimplifyApi,
  savedDocument,
  simplification,
} from '../testing/fakes';
import { App } from './app';
import { routes } from './app.routes';
import { AuthApi } from './core/auth-api';
import { HistoryApi } from './core/history-api';
import { Session } from './core/session';
import { SimplifyApi } from './core/simplify-api';

describe('App', () => {
  let history: FakeHistoryApi;
  let simplify: FakeSimplifyApi;
  let deleteAccount: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    localStorage.clear();
    history = new FakeHistoryApi();
    simplify = new FakeSimplifyApi();
    history.conversationList = [
      { id: 'c1', title: 'Contrato de locação', createdAt: '2026-12-01', updatedAt: '2026-12-01' },
      { id: 'c2', title: 'Notificação de despejo', createdAt: '2026-12-02', updatedAt: '2026-12-03' },
    ];
    deleteAccount = vi.fn().mockResolvedValue(undefined);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        // Igual ao app.config.ts: o id da URL /c/:id chega à tela como input.
        provideRouter(routes, withComponentInputBinding()),
        { provide: HistoryApi, useValue: history },
        { provide: SimplifyApi, useValue: simplify },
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

  it('ao enviar o primeiro documento, a conversa aparece no menu na hora', async () => {
    TestBed.inject(Session).start(fakeLogin());
    const pending = deferred<SimplifyResponse>();
    simplify.next = () => pending.promise;
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const menuItems = () =>
      [...page.querySelectorAll('.conversation-list li')].map((li) => li.textContent?.trim());

    const textarea = page.querySelector('textarea')!;
    textarea.value = 'Contrato de aluguel...';
    textarea.dispatchEvent(new Event('input'));
    await settle();
    page.querySelector('app-composer form')!.dispatchEvent(new Event('submit'));
    await settle();

    // Ainda traduzindo: a conversa provisória já está no topo do menu.
    expect(menuItems()[0]).toContain('Nova conversa');

    history.conversationList = [
      { id: 'c3', title: 'Contrato de aluguel', createdAt: '2026-12-05', updatedAt: '2026-12-05' },
      ...history.conversationList,
    ];
    pending.resolve({ ...simplification(), documentId: 'd1', conversationId: 'c3' });
    await settle();
    await settle();

    // Tradução pronta: a provisória dá lugar à conversa de verdade.
    expect(menuItems()).not.toContain('Nova conversa');
    expect(menuItems()[0]).toBe('Contrato de aluguel');
  });

  describe('lixeira das conversas', () => {
    const titles = (page: HTMLElement) =>
      [...page.querySelectorAll('.conversation-list a')].map((a) => a.textContent?.trim());
    const trashOf = (page: HTMLElement, title: string) =>
      page.querySelector<HTMLButtonElement>(`[aria-label="Apagar a conversa ${title}"]`)!;

    it('cancelar não apaga nada', async () => {
      TestBed.inject(Session).start(fakeLogin());
      const { page, settle } = await render();

      trashOf(page, 'Contrato de locação').click();
      await settle();
      expect(page.querySelector('app-delete-conversation-dialog')?.textContent).toContain(
        '“Contrato de locação” será apagada para sempre',
      );
      button(page, 'Cancelar').click();
      await settle();

      expect(history.deleted).toEqual([]);
      expect(titles(page)).toHaveLength(2);
    });

    it('confirmar apaga só aquela conversa', async () => {
      TestBed.inject(Session).start(fakeLogin());
      const { page, settle } = await render();

      trashOf(page, 'Contrato de locação').click();
      await settle();
      button(page, 'Apagar').click();
      await settle();

      expect(history.deleted).toEqual(['c1']);
      expect(titles(page)).toEqual(['Notificação de despejo']);
      expect(page.querySelector('app-delete-conversation-dialog')).toBeNull();
    });

    it('apagar a conversa aberta volta para uma conversa nova', async () => {
      TestBed.inject(Session).start(fakeLogin());
      history.documentsById.set('d1', savedDocument('d1', 'c2', '2026-12-03T10:00:00Z'));
      const router = TestBed.inject(Router);
      const { page, settle } = await render();
      await router.navigateByUrl('/c/c2');
      // Abrir a conversa faz duas buscas seguidas (lista de documentos, depois cada um).
      for (let i = 0; i < 5 && !page.querySelector('app-simplification-card'); i++) {
        await settle();
      }
      expect(page.querySelector('app-simplification-card')).toBeTruthy();

      trashOf(page, 'Notificação de despejo').click();
      await settle();
      button(page, 'Apagar').click();
      await settle();

      expect(router.url).toBe('/');
      expect(page.querySelector('.welcome h1')?.textContent).toContain('Qual documento');
    });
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
