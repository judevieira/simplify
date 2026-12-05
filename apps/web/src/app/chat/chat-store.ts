import { computed, inject, Injectable, signal } from '@angular/core';
import { apiErrorInfo } from '../core/api-error';
import { ConversationStore } from '../core/conversation-store';
import { Clarification, HistoryApi, SavedDocument } from '../core/history-api';
import { isSaved, SimplifyApi, SimplifyResponse } from '../core/simplify-api';
import {
  AnswerReply,
  AssistantReply,
  Outgoing,
  SimplificationReply,
  ThreadEntry,
  userMessageFor,
} from './thread';

/**
 * O fio da conversa aberta: documentos e perguntas em ordem de horário.
 * Fica no nível do app (root) para não se perder quando a URL muda de "/"
 * para "/c/:id" logo depois de a primeira tradução criar a conversa.
 */
@Injectable({ providedIn: 'root' })
export class ChatStore {
  private readonly simplify = inject(SimplifyApi);
  private readonly history = inject(HistoryApi);
  private readonly conversations = inject(ConversationStore);

  readonly entries = signal<ThreadEntry[]>([]);
  /** Nulo numa conversa nova (ainda sem documento) e para quem não tem conta. */
  readonly conversationId = signal<string | null>(null);
  readonly opening = signal(false);
  readonly openError = signal<string | null>(null);

  readonly busy = computed(() => this.entries().some((entry) => entry.reply.kind === 'loading'));
  readonly hasSavedDocument = computed(() =>
    this.entries().some(
      (entry) => entry.reply.kind === 'simplification' && entry.reply.documentId !== null,
    ),
  );

  private nextKey = 1;
  /**
   * Muda a cada troca de conversa. Uma resposta que chega depois da troca
   * pertence à conversa anterior e é ignorada.
   */
  private generation = 0;

  /** Começa uma conversa nova, vazia. */
  reset(): void {
    this.generation++;
    this.entries.set([]);
    this.conversationId.set(null);
    this.opening.set(false);
    this.openError.set(null);
  }

  /** Reabre uma conversa salva: busca documentos e perguntas e junta por horário. */
  async open(conversationId: string): Promise<void> {
    if (conversationId === this.conversationId()) {
      return;
    }
    this.reset();
    const generation = this.generation;
    this.conversationId.set(conversationId);
    this.opening.set(true);
    try {
      const [summaries, questions] = await Promise.all([
        this.history.documents(conversationId),
        this.history.questions(conversationId),
      ]);
      const documents = await Promise.all(
        summaries.map((summary) => this.history.document(summary.id)),
      );
      if (generation !== this.generation) {
        return;
      }
      const entries = [
        ...documents.map((document) => this.savedDocumentEntry(document)),
        ...questions.map((question) => this.savedQuestionEntry(question)),
      ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      this.entries.set(entries);
    } catch (error) {
      if (generation === this.generation) {
        const info = apiErrorInfo(error);
        this.openError.set(
          info.status === 404 ? 'Esta conversa não existe ou foi apagada.' : info.message,
        );
      }
    } finally {
      if (generation === this.generation) {
        this.opening.set(false);
      }
    }
  }

  sendText(text: string): Promise<void> {
    return this.submit({ kind: 'text', text });
  }

  sendFile(file: File): Promise<void> {
    return this.submit({ kind: 'file', file });
  }

  ask(question: string): Promise<void> {
    return this.submit({ kind: 'question', text: question });
  }

  /** Reenvia o que deu erro, sem a pessoa precisar digitar de novo. */
  async retry(key: number): Promise<void> {
    const entry = this.entries().find((item) => item.key === key);
    if (entry?.outgoing == null) {
      return;
    }
    this.setReply(key, { kind: 'loading' });
    await this.run(key, entry.outgoing);
  }

  /** 👍 ou 👎. Mostra na hora e desfaz se a API recusar. */
  async rate(key: number, isPositive: boolean): Promise<void> {
    const entry = this.entries().find((item) => item.key === key);
    if (entry?.reply.kind !== 'simplification' || entry.reply.documentId === null) {
      return;
    }
    const previous = entry.reply.feedback;
    this.setReply(key, { ...entry.reply, feedback: isPositive });
    try {
      await this.history.rate(entry.reply.documentId, isPositive);
    } catch {
      this.setReply(key, { ...entry.reply, feedback: previous });
    }
  }

  private async submit(outgoing: Outgoing): Promise<void> {
    const key = this.nextKey++;
    this.entries.update((entries) => [
      ...entries,
      {
        key,
        createdAt: new Date().toISOString(),
        user: userMessageFor(outgoing),
        reply: { kind: 'loading' },
        outgoing,
      },
    ]);
    await this.run(key, outgoing);
  }

  private async run(key: number, outgoing: Outgoing): Promise<void> {
    const generation = this.generation;
    const conversationId = this.conversationId();
    // Primeiro documento de uma conversa nova: o menu mostra a conversa na hora.
    const createsConversation = outgoing.kind !== 'question' && conversationId === null;
    if (createsConversation) {
      this.conversations.beginCreating();
    }
    try {
      let reply: AssistantReply;
      if (outgoing.kind === 'question') {
        if (conversationId === null) {
          throw new Error('Pergunta sem conversa aberta.');
        }
        reply = answerReply(await this.history.ask(conversationId, outgoing.text));
      } else {
        const response =
          outgoing.kind === 'text'
            ? await this.simplify.text(outgoing.text, conversationId)
            : await this.simplify.file(outgoing.file, conversationId);
        reply = simplificationReply(response);
        if (isSaved(response) && generation === this.generation && conversationId === null) {
          this.conversationId.set(response.conversationId);
        }
      }
      if (generation === this.generation) {
        this.setReply(key, reply, true);
      }
      // Documento novo ou pergunta mudam a ordem (e às vezes o nome) das conversas.
      if (reply.kind === 'simplification' ? reply.documentId !== null : true) {
        const refreshing = this.conversations.refresh();
        // Na conversa nova, espera a lista chegar para trocar o item provisório
        // pelo verdadeiro sem o menu "piscar".
        if (createsConversation) {
          await refreshing;
        }
      }
    } catch (error) {
      if (generation === this.generation) {
        this.setReply(key, { kind: 'error', error: apiErrorInfo(error) });
      }
    } finally {
      if (createsConversation) {
        this.conversations.finishCreating();
      }
    }
  }

  private setReply(key: number, reply: AssistantReply, delivered = false): void {
    this.entries.update((entries) =>
      entries.map((entry) =>
        entry.key === key
          ? { ...entry, reply, outgoing: delivered ? null : entry.outgoing }
          : entry,
      ),
    );
  }

  private savedDocumentEntry(document: SavedDocument): ThreadEntry {
    return {
      key: this.nextKey++,
      createdAt: document.createdAt,
      user: {
        kind: 'document',
        inputType: document.inputType,
        text: document.sourceText,
        fileName: null,
      },
      reply: {
        kind: 'simplification',
        documentId: document.id,
        result: document.result,
        metrics: document.metrics,
        aiDisclaimer: document.aiDisclaimer,
        feedback: document.feedback,
      },
      outgoing: null,
    };
  }

  private savedQuestionEntry(question: Clarification): ThreadEntry {
    return {
      key: this.nextKey++,
      createdAt: question.createdAt,
      user: { kind: 'question', text: question.question },
      reply: answerReply(question),
      outgoing: null,
    };
  }
}

function simplificationReply(response: SimplifyResponse): SimplificationReply {
  return {
    kind: 'simplification',
    documentId: isSaved(response) ? response.documentId : null,
    result: response.result,
    metrics: response.metrics,
    aiDisclaimer: response.aiDisclaimer,
    feedback: null,
  };
}

function answerReply(clarification: Clarification): AnswerReply {
  return {
    kind: 'answer',
    answer: clarification.answer,
    wasRefused: clarification.wasRefused,
    aiDisclaimer: clarification.aiDisclaimer,
  };
}
