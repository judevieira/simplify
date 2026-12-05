import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SavedSimplificationResponse } from '@simplify/shared';
import { fakeLogin } from '../../testing/fake-login';
import { apiError, FakeHistoryApi, FakeSimplifyApi, simplification } from '../../testing/fakes';
import { routes } from '../app.routes';
import { HistoryApi } from '../core/history-api';
import { Session } from '../core/session';
import { SimplifyApi } from '../core/simplify-api';
import { ChatPage } from './chat-page';

describe('ChatPage', () => {
  let simplify: FakeSimplifyApi;
  let history: FakeHistoryApi;

  beforeEach(() => {
    localStorage.clear();
    simplify = new FakeSimplifyApi();
    history = new FakeHistoryApi();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: SimplifyApi, useValue: simplify },
        { provide: HistoryApi, useValue: history },
      ],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(ChatPage);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };
    const send = async (text: string) => {
      const textarea = page.querySelector('textarea')!;
      textarea.value = text;
      textarea.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      page.querySelector('app-composer form')!.dispatchEvent(new Event('submit'));
      await settle();
    };
    return { fixture, page, send, settle };
  }

  describe('sem conta', () => {
    it('avisa que nada fica salvo', async () => {
      const { page } = await render();
      expect(page.querySelector('.note')?.textContent).toContain('nada fica salvo');
    });

    it('no primeiro envio, mostra os termos e só envia depois do aceite (RF-12)', async () => {
      const { page, send, settle } = await render();
      await send('Contrato de locação...');

      expect(simplify.sent).toHaveLength(0);
      const dialog = page.querySelector('app-terms-dialog')!;
      const accept = [...dialog.querySelectorAll('button')].find((b) => b.textContent?.includes('Aceitar'))!;
      expect(accept.disabled).toBe(true);

      dialog.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
      await settle();
      accept.click();
      await settle();

      expect(simplify.sent).toHaveLength(1);
      expect(page.querySelector('app-terms-dialog')).toBeNull();
      expect(page.querySelector('app-simplification-card')).toBeTruthy();
    });

    it('depois de aceitar uma vez, não pergunta de novo', async () => {
      localStorage.setItem('simplify.termsAcceptedAt', '2026-12-05T00:00:00Z');
      const { page, send } = await render();
      await send('Contrato...');
      expect(page.querySelector('app-terms-dialog')).toBeNull();
      expect(simplify.sent).toHaveLength(1);
    });

    it('cota esgotada oferece criar conta', async () => {
      localStorage.setItem('simplify.termsAcceptedAt', 'x');
      simplify.next = async () => {
        throw apiError(429, 'DAILY_LIMIT_REACHED', 'Você atingiu o limite de 2 simplificações por dia sem conta.');
      };
      const { page, send } = await render();
      await send('Contrato...');

      const error = page.querySelector('.error-reply')!;
      expect(error.textContent).toContain('limite de 2');
      expect(error.textContent).toContain('Criar conta grátis');
    });

    it('conteúdo que não é jurídico mostra a mensagem da API, sem "tentar de novo"', async () => {
      localStorage.setItem('simplify.termsAcceptedAt', 'x');
      simplify.next = async () => {
        throw apiError(422, 'NOT_LEGAL', 'Este conteúdo não parece ser de natureza jurídica.');
      };
      const { page, send } = await render();
      await send('receita de bolo');

      expect(page.querySelector('.error-reply')?.textContent).toContain('não parece ser de natureza jurídica');
      expect(page.querySelector('.error-reply button')).toBeNull();
    });
  });

  describe('com conta', () => {
    beforeEach(() => TestBed.inject(Session).start(fakeLogin()));

    const saved = (): SavedSimplificationResponse => ({
      ...simplification(),
      documentId: 'doc-1',
      conversationId: 'conv-1',
    });

    it('a primeira tradução leva para a URL da conversa e a caixa passa a perguntar', async () => {
      simplify.next = async () => saved();
      const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const { page, send } = await render();
      await send('Contrato...');

      expect(navigate).toHaveBeenCalledWith(['/c', 'conv-1']);
      expect(page.querySelector('textarea')!.placeholder).toContain('Pergunte');
      expect(page.querySelector('.note')?.textContent).toContain('todos os documentos desta conversa');
    });

    it('na conversa, o texto vira pergunta; o botão troca para documento novo', async () => {
      simplify.next = async () => saved();
      vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const { page, send, settle } = await render();
      await send('Contrato...');

      await send('o que é fiador?');
      expect(history.asked).toEqual([{ conversationId: 'conv-1', question: 'o que é fiador?' }]);

      page.querySelector<HTMLButtonElement>('.mode-chip')!.click();
      await settle();
      expect(page.querySelector('.note')?.textContent).toContain('traduzido sozinho');
      await send('Outro contrato...');
      expect(simplify.sent.map((item) => item.conversationId)).toEqual([null, 'conv-1']);
      // Depois de enviar o documento, volta a perguntar.
      expect(page.querySelector('textarea')!.placeholder).toContain('Pergunte');
    });
  });
});
