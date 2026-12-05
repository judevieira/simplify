import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClarificationResult, SimplificationResult } from '@simplify/shared';
import { AIEngineUnavailableError } from '../../domain/ai/ai-engine-unavailable.error';
import { AIEngineStrategy } from '../../domain/ai/ai-engine.strategy';
import { ClarificationContext } from '../../domain/ai/clarification-context';
import { EngineSimplification } from '../../domain/ai/engine-simplification';
import { buildClarificationMessage } from './clarification-message';
import {
  CLARIFICATION_INSTRUCTION,
  CLARIFICATION_SCHEMA,
} from './gemini-clarification.prompt';
import { RESPONSE_SCHEMA, SYSTEM_INSTRUCTION } from './gemini.prompt';

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_TIMEOUT_MS = 60000;

interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: { text?: string; thought?: boolean }[];
    };
  }[];
}

interface GeminiRequest {
  systemInstruction: string;
  responseSchema: object;
  userText: string;
}

@Injectable()
export class GeminiEngine extends AIEngineStrategy {
  private readonly logger = new Logger(GeminiEngine.name);
  private readonly apiKey: string;
  private readonly primaryModel: string;
  private readonly fallbackModel: string;
  private readonly timeoutMs: number;

  constructor(config: ConfigService) {
    super();
    this.apiKey = config.getOrThrow<string>('GEMINI_API_KEY');
    this.primaryModel = config.getOrThrow<string>('GEMINI_MODEL');
    this.fallbackModel = config.getOrThrow<string>('GEMINI_FALLBACK_MODEL');
    this.timeoutMs = Number(
      config.get<string>('GEMINI_TIMEOUT_MS') ?? DEFAULT_TIMEOUT_MS,
    );
  }

  async simplify(anonymizedText: string): Promise<EngineSimplification> {
    const { value, fromFallback } = await this.withFallback((model) =>
      this.simplifyWith(model, anonymizedText),
    );
    return { result: value, fromFallback };
  }

  async clarify(context: ClarificationContext): Promise<ClarificationResult> {
    const userText = buildClarificationMessage(context);
    const { value } = await this.withFallback((model) =>
      this.clarifyWith(model, userText),
    );
    return value;
  }

  /** Tenta o modelo principal e, se falhar, o reserva. Diz qual respondeu. */
  private async withFallback<T>(
    call: (model: string) => Promise<T>,
  ): Promise<{ value: T; fromFallback: boolean }> {
    try {
      return { value: await call(this.primaryModel), fromFallback: false };
    } catch (primaryError) {
      this.logger.warn(
        `Modelo principal falhou (${this.errorMessage(primaryError)}). Tentando o reserva: ${this.fallbackModel}`,
      );
    }

    try {
      return { value: await call(this.fallbackModel), fromFallback: true };
    } catch (fallbackError) {
      throw new AIEngineUnavailableError(
        `Os modelos principal e reserva falharam. Último erro: ${this.errorMessage(fallbackError)}`,
      );
    }
  }

  private async simplifyWith(
    model: string,
    anonymizedText: string,
  ): Promise<SimplificationResult> {
    const result = await this.requestJson(model, {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseSchema: RESPONSE_SCHEMA,
      userText: anonymizedText,
    });
    if (!this.isSimplificationResult(result)) {
      throw new Error(`${model} devolveu um JSON fora do formato esperado`);
    }
    result.citizenTranslation = this.normalizeLineBreaks(
      result.citizenTranslation,
    );
    return result;
  }

  private async clarifyWith(
    model: string,
    userText: string,
  ): Promise<ClarificationResult> {
    const result = await this.requestJson(model, {
      systemInstruction: CLARIFICATION_INSTRUCTION,
      responseSchema: CLARIFICATION_SCHEMA,
      userText,
    });
    if (!this.isClarificationResult(result)) {
      throw new Error(`${model} devolveu um JSON fora do formato esperado`);
    }
    result.answer = this.normalizeLineBreaks(result.answer);
    return result;
  }

  private async requestJson(
    model: string,
    request: GeminiRequest,
  ): Promise<unknown> {
    const response = await fetch(`${API_URL}/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': this.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: request.userText }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: request.responseSchema,
        },
      }),
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!response.ok) {
      throw new Error(`${model} respondeu HTTP ${response.status}`);
    }

    const data = (await response.json()) as GeminiResponse;
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const answerText = parts
      .filter((part) => part.text && !part.thought)
      .map((part) => part.text)
      .join('');

    return JSON.parse(answerText) as unknown;
  }

  private isSimplificationResult(
    value: unknown,
  ): value is SimplificationResult {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const candidate = value as Record<string, unknown>;
    return (
      typeof candidate.isJuridico === 'boolean' &&
      typeof candidate.citizenTranslation === 'string' &&
      typeof candidate.executiveSummary === 'string' &&
      Array.isArray(candidate.actionsAndDeadlines) &&
      Array.isArray(candidate.glossary) &&
      (candidate.subject === undefined || typeof candidate.subject === 'string')
    );
  }

  private isClarificationResult(value: unknown): value is ClarificationResult {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const candidate = value as Record<string, unknown>;
    return (
      typeof candidate.wasRefused === 'boolean' &&
      typeof candidate.answer === 'string' &&
      candidate.answer.trim() !== ''
    );
  }

  private normalizeLineBreaks(text: string): string {
    return text.replaceAll('\\n', '\n');
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
