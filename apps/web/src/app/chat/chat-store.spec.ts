import { TestBed } from '@angular/core/testing';
import { SavedSimplificationResponse } from '@simplify/shared';
import {
  apiError,
  clarification,
  deferred,
  FakeHistoryApi,
  FakeSimplifyApi,
  savedDocument,
  simplification,
} from '../../testing/fakes';
import { ConversationStore } from '../core/conversation-store';
import { HistoryApi } from '../core/history-api';
import { SimplifyApi, SimplifyResponse } from '../core/simplify-api';
import { ChatStore } from './chat-store';

describe('ChatStore', () => {
  let store: ChatStore;
  let simplify: FakeSimplifyApi;
  let history: FakeHistoryApi;
  let refreshes: number;
  let creating: string[];

  beforeEach(() => {
    localStorage.clear();
    simplify = new FakeSimplifyApi();
    history = new FakeHistoryApi();
    refreshes = 0;
    creating = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: SimplifyApi, useValue: simplify },
        { provide: HistoryApi, useValue: history },
        {
          provide: ConversationStore,
          useValue: {
            refresh: async () => void refreshes++,
            beginCreating: () => creating.push('início'),
            finishCreating: () => creating.push('fim'),
          },
        },
      ],
    });
    store = TestBed.inject(ChatStore);
  });

  const saved = (conversationId: string, documentId = 'doc-1'): SavedSimplificationResponse => ({
    ...simplification(),
    documentId,
    conversationId,
  });

  it('sem conta: traduz, mostra a resposta e não cria conversa', async () => {
    await store.sendText('Cláusula 1...');

    const [entry] = store.entries();
    expect(entry.user).toEqual({ kind: 'document', inputType: 'TEXT', text: 'Cláusula 1...', fileName: null });
    expect(entry.reply.kind).toBe('simplification');
    expect(store.conversationId()).toBeNull();
    expect(store.hasSavedDocument()).toBe(false);
    expect(refreshes).toBe(0);
  });

  it('mostra "carregando" enquanto a API não responde', async () => {
    const pending = deferred<SimplifyResponse>();
    simplify.next = () => pending.promise;

    const sending = store.sendText('texto');
    expect(store.busy()).toBe(true);
    expect(store.entries()[0].reply.kind).toBe('loading');

    pending.resolve(simplification());
    await sending;
    expect(store.busy()).toBe(false);
  });

  it('com conta: a primeira tradução cria a conversa e atualiza o menu', async () => {
    simplify.next = async () => saved('conv-1');
    await store.sendText('texto');

    expect(store.conversationId()).toBe('conv-1');
    expect(store.hasSavedDocument()).toBe(true);
    expect(refreshes).toBe(1);
  });

  it('primeiro documento: avisa o menu na hora e encerra quando a resposta chega', async () => {
    const pending = deferred<SimplifyResponse>();
    simplify.next = () => pending.promise;

    const sending = store.sendText('texto');
    expect(creating).toEqual(['início']);

    pending.resolve(saved('conv-1'));
    await sending;
    expect(creating).toEqual(['início', 'fim']);
  });

  it('se a tradução falhar, a conversa provisória some', async () => {
    simplify.next = async () => {
      throw apiError(503, 'AI_UNAVAILABLE', 'fora do ar');
    };
    await store.sendText('texto');
    expect(creating).toEqual(['início', 'fim']);
  });

  it('documento numa conversa que já existe não cria conversa provisória', async () => {
    simplify.next = async () => saved('conv-1');
    await store.sendText('primeiro');
    creating = [];
    await store.sendText('segundo');
    await store.ask('pergunta');
    expect(creating).toEqual([]);
  });

  it('com a conversa aberta, o próximo documento vai para ela', async () => {
    simplify.next = async () => saved('conv-1');
    await store.sendText('primeiro');
    await store.sendFile(new File(['x'], 'segundo.pdf'));

    expect(simplify.sent.map((item) => item.conversationId)).toEqual([null, 'conv-1']);
    expect(store.entries()[1].user).toMatchObject({ inputType: 'PDF', fileName: 'segundo.pdf' });
  });

  it('pergunta vai para a conversa aberta e mostra a recusa', async () => {
    simplify.next = async () => saved('conv-1');
    await store.sendText('documento');
    history.nextAnswer = async () => clarification('vale a pena pagar?', 'x', true);
    await store.ask('vale a pena pagar?');

    expect(history.asked).toEqual([{ conversationId: 'conv-1', question: 'vale a pena pagar?' }]);
    expect(store.entries()[1].reply).toMatchObject({ kind: 'answer', wasRefused: true });
  });

  it('reabre a conversa juntando documentos e perguntas por horário', async () => {
    history.documentsById.set('d1', savedDocument('d1', 'conv-1', '2026-12-01T10:00:00Z'));
    history.documentsById.set('d2', savedDocument('d2', 'conv-1', '2026-12-01T12:00:00Z'));
    history.questionsByConversation.set('conv-1', [
      clarification('o que é fiador?', '2026-12-01T11:00:00Z'),
    ]);

    await store.open('conv-1');

    expect(store.entries().map((entry) => entry.createdAt)).toEqual([
      '2026-12-01T10:00:00Z',
      '2026-12-01T11:00:00Z',
      '2026-12-01T12:00:00Z',
    ]);
    expect(store.entries()[0].user).toMatchObject({ text: 'Texto de d1' });
    expect(store.opening()).toBe(false);
  });

  it('conversa de outra pessoa ou apagada mostra aviso', async () => {
    history.openFails = apiError(404, 'CONVERSATION_NOT_FOUND', 'x');
    await store.open('conv-x');
    expect(store.openError()).toBe('Esta conversa não existe ou foi apagada.');
  });

  it('resposta que chega depois de trocar de conversa é ignorada', async () => {
    const pending = deferred<SimplifyResponse>();
    simplify.next = () => pending.promise;
    const sending = store.sendText('texto');

    store.reset();
    pending.resolve(saved('conv-1'));
    await sending;

    expect(store.entries()).toEqual([]);
    expect(store.conversationId()).toBeNull();
  });

  it('erro de IA fora do ar permite tentar de novo sem digitar outra vez', async () => {
    simplify.next = async () => {
      throw apiError(503, 'AI_UNAVAILABLE', 'O serviço está indisponível.');
    };
    await store.sendText('texto original');
    const [failed] = store.entries();
    expect(failed.reply).toMatchObject({ kind: 'error', error: { retryable: true } });

    simplify.next = async () => simplification();
    await store.retry(failed.key);

    expect(store.entries()[0].reply.kind).toBe('simplification');
    expect(simplify.sent.map((item) => item.content)).toEqual(['texto original', 'texto original']);
  });

  it('cota anônima esgotada vira erro com o código da API', async () => {
    simplify.next = async () => {
      throw apiError(429, 'DAILY_LIMIT_REACHED', 'Você atingiu o limite.');
    };
    await store.sendText('texto');
    expect(store.entries()[0].reply).toMatchObject({
      kind: 'error',
      error: { code: 'DAILY_LIMIT_REACHED', retryable: false },
    });
  });

  it('avaliação aparece na hora e volta atrás se a API falhar', async () => {
    simplify.next = async () => saved('conv-1', 'doc-9');
    await store.sendText('texto');
    const key = store.entries()[0].key;

    await store.rate(key, true);
    expect(history.rated).toEqual([{ documentId: 'doc-9', isPositive: true }]);
    expect(store.entries()[0].reply).toMatchObject({ feedback: true });

    history.rateFails = true;
    await store.rate(key, false);
    expect(store.entries()[0].reply).toMatchObject({ feedback: true });
  });
});
