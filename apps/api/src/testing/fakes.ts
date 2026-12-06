import {
  AI_DISCLAIMER,
  ClarificationResult,
  SimplificationResult,
} from '@simplify/shared';
import { SimplificationOutcome } from '../application/simplification-outcome';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { ClarificationContext } from '../domain/ai/clarification-context';
import { EngineSimplification } from '../domain/ai/engine-simplification';
import {
  ClarificationQuery,
  NewClarificationQuery,
} from '../domain/clarification/clarification-query';
import { ClarificationQueryRepository } from '../domain/clarification/clarification-query.repository';
import { Conversation } from '../domain/conversation/conversation';
import { ConversationRepository } from '../domain/conversation/conversation.repository';
import { TokenService } from '../domain/auth/token-service';
import {
  NewSavedDocument,
  SavedDocument,
  SavedDocumentSummary,
} from '../domain/document/saved-document';
import { SavedDocumentRepository } from '../domain/document/saved-document.repository';
import { FeedbackRepository } from '../domain/document/feedback.repository';
import { AnonymousUsageRepository } from '../domain/quota/anonymous-usage.repository';
import { IpHasher } from '../domain/quota/ip-hasher';
import { DataEncryptor } from '../domain/security/data-encryptor';
import { PasswordHasher } from '../domain/user/password-hasher';
import { NewUser, User } from '../domain/user/user';
import { UserRepository } from '../domain/user/user.repository';

export class InMemoryConversations extends ConversationRepository {
  readonly items: Conversation[] = [];

  create(userId: string, title: string): Promise<Conversation> {
    const now = new Date();
    const conversation = {
      id: `conv-${this.items.length + 1}`,
      userId,
      title,
      createdAt: now,
      updatedAt: now,
    };
    this.items.push(conversation);
    return Promise.resolve(conversation);
  }

  listByUser(userId: string): Promise<Conversation[]> {
    return Promise.resolve(this.items.filter((c) => c.userId === userId));
  }

  findByIdForUser(id: string, userId: string): Promise<Conversation | null> {
    return Promise.resolve(
      this.items.find((c) => c.id === id && c.userId === userId) ?? null,
    );
  }

  rename(): Promise<Conversation> {
    throw new Error('não usado');
  }

  deleteForUser(): Promise<boolean> {
    throw new Error('não usado');
  }
}

export class InMemoryDocuments extends SavedDocumentRepository {
  readonly items: SavedDocument[] = [];

  constructor(private readonly conversations = new InMemoryConversations()) {
    super();
  }

  listByConversation(conversationId: string): Promise<SavedDocumentSummary[]> {
    return Promise.resolve(
      this.items
        .filter((d) => d.conversationId === conversationId)
        .map(({ id, title, inputType, createdAt }) => ({
          id,
          title,
          inputType,
          createdAt,
        })),
    );
  }

  findAllByConversation(conversationId: string): Promise<SavedDocument[]> {
    return Promise.resolve(
      this.items.filter((d) => d.conversationId === conversationId),
    );
  }

  findByIdForUser(id: string, userId: string): Promise<SavedDocument | null> {
    const document = this.items.find((d) => d.id === id);
    const owner = this.conversations.items.find(
      (c) => c.id === document?.conversationId,
    );
    return Promise.resolve(owner?.userId === userId ? document! : null);
  }

  create(document: NewSavedDocument): Promise<SavedDocument> {
    const saved = {
      ...document,
      id: `doc-${this.items.length + 1}`,
      createdAt: new Date(),
    };
    this.items.push(saved);
    return Promise.resolve(saved);
  }
}

export function outcomeWith(subject?: string): SimplificationOutcome {
  const anonymizedResult: SimplificationResult = {
    isJuridico: true,
    citizenTranslation: 'O CPF [DADO_PESSOAL_1] deve pagar.',
    executiveSummary: 'Cobrança.',
    actionsAndDeadlines: [],
    glossary: [],
    subject,
  };
  return {
    response: {
      result: {
        ...anonymizedResult,
        citizenTranslation: 'O CPF 538.294.176-03 deve pagar.',
      },
      metrics: {
        originalChars: 50,
        simplifiedChars: 32,
        originalReadability: 20,
        simplifiedReadability: 60,
      },
      aiDisclaimer: AI_DISCLAIMER,
    },
    history: {
      anonymizedSourceText: 'O devedor, CPF [DADO_PESSOAL_1], deve pagar.',
      anonymizedResult,
      replacements: { '[DADO_PESSOAL_1]': '538.294.176-03' },
      wasCacheHit: false,
      processingTimeMs: 1200,
    },
  };
}

export class FakeEncryptor extends DataEncryptor {
  encrypt(plainText: string): string {
    return `cifrado(${Buffer.from(plainText).toString('base64')})`;
  }

  decrypt(payload: string): string {
    return Buffer.from(payload.slice(8, -1), 'base64').toString('utf8');
  }
}

export class InMemoryUsers extends UserRepository {
  readonly items: User[] = [];

  constructor(...ids: string[]) {
    super();
    ids.forEach((id) => this.add(id));
  }

  add(id: string, password = 'senha1234'): User {
    const user = {
      id,
      name: id,
      email: `${id}@email.com`,
      passwordHash: `hash:${password}`,
      termsAcceptedAt: new Date(),
      createdAt: new Date(),
    };
    this.items.push(user);
    return user;
  }

  findByEmail(email: string): Promise<User | null> {
    return Promise.resolve(this.items.find((u) => u.email === email) ?? null);
  }

  findById(id: string): Promise<User | null> {
    return Promise.resolve(this.items.find((u) => u.id === id) ?? null);
  }

  create(user: NewUser): Promise<User> {
    const created = {
      ...user,
      id: `user-${this.items.length + 1}`,
      createdAt: new Date(),
    };
    this.items.push(created);
    return Promise.resolve(created);
  }

  deleteById(id: string): Promise<void> {
    const index = this.items.findIndex((u) => u.id === id);
    if (index >= 0) {
      this.items.splice(index, 1);
    }
    return Promise.resolve();
  }
}

export class FakePasswordHasher extends PasswordHasher {
  hash(password: string): Promise<string> {
    return Promise.resolve(`hash:${password}`);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `hash:${password}`);
  }
}

export class InMemoryFeedbacks extends FeedbackRepository {
  readonly items = new Map<string, boolean>();

  save(documentId: string, isPositive: boolean): Promise<void> {
    this.items.set(documentId, isPositive);
    return Promise.resolve();
  }

  findByDocument(documentId: string): Promise<boolean | null> {
    return Promise.resolve(this.items.get(documentId) ?? null);
  }
}

export class InMemoryAnonymousUsage extends AnonymousUsageRepository {
  readonly counts = new Map<string, number>();

  increment(ipHash: string, day: Date): Promise<number> {
    const key = `${ipHash}|${day.toISOString()}`;
    const count = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, count);
    return Promise.resolve(count);
  }
}

export class FakeIpHasher extends IpHasher {
  hash(ip: string): string {
    return `hash(${ip})`;
  }
}

export class InMemoryClarificationQueries extends ClarificationQueryRepository {
  readonly items: ClarificationQuery[] = [];

  create(query: NewClarificationQuery): Promise<ClarificationQuery> {
    const saved = {
      ...query,
      id: `query-${this.items.length + 1}`,
      createdAt: new Date(),
    };
    this.items.push(saved);
    return Promise.resolve(saved);
  }

  listByConversation(conversationId: string): Promise<ClarificationQuery[]> {
    return Promise.resolve(
      this.items.filter((q) => q.conversationId === conversationId),
    );
  }

  async listRecent(
    conversationId: string,
    limit: number,
  ): Promise<ClarificationQuery[]> {
    const all = await this.listByConversation(conversationId);
    return all.slice(-limit);
  }
}

export function documentWith(
  conversationId: string,
  title: string,
  anonymizedSourceText: string,
  map: Record<string, string>,
  encryptor: DataEncryptor,
): NewSavedDocument {
  return {
    conversationId,
    title,
    inputType: 'TEXT',
    translationPayload: {
      isJuridico: true,
      citizenTranslation: '',
      executiveSummary: '',
      actionsAndDeadlines: [],
      glossary: [],
    },
    anonymizationMap: encryptor.encrypt(JSON.stringify(map)),
    anonymizedSourceText,
    wasCacheHit: false,
    processingTimeMs: null,
    originalChars: 0,
    simplifiedChars: 0,
    readabilityScore: null,
  };
}

export class FakeClarifyingAI extends AIEngineStrategy {
  answer: ClarificationResult | Error = {
    wasRefused: false,
    answer: 'Resposta da IA.',
  };
  readonly received: ClarificationContext[] = [];

  simplify(): Promise<EngineSimplification> {
    throw new Error('não usado');
  }

  clarify(context: ClarificationContext): Promise<ClarificationResult> {
    this.received.push(context);
    return this.answer instanceof Error
      ? Promise.reject(this.answer)
      : Promise.resolve(this.answer);
  }
}

export class FakeTokenService extends TokenService {
  issue(userId: string): Promise<string> {
    return Promise.resolve(`token-${userId}`);
  }

  verify(token: string): Promise<string | null> {
    return Promise.resolve(
      token.startsWith('token-') ? token.slice('token-'.length) : null,
    );
  }
}
