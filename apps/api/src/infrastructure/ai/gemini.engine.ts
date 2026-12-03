import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SimplificationResult } from '@simplify/shared';
import { AIEngineUnavailableError } from '../../domain/ai/ai-engine-unavailable.error';
import { AIEngineStrategy } from '../../domain/ai/ai-engine.strategy';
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

  async simplify(anonymizedText: string): Promise<SimplificationResult> {
    try {
      return await this.callModel(this.primaryModel, anonymizedText);
    } catch (primaryError) {
      this.logger.warn(
        `Modelo principal falhou (${this.errorMessage(primaryError)}). Tentando o reserva: ${this.fallbackModel}`,
      );
    }

    try {
      return await this.callModel(this.fallbackModel, anonymizedText);
    } catch (fallbackError) {
      throw new AIEngineUnavailableError(
        `Os modelos principal e reserva falharam. Último erro: ${this.errorMessage(fallbackError)}`,
      );
    }
  }

  private async callModel(
    model: string,
    anonymizedText: string,
  ): Promise<SimplificationResult> {
    const response = await fetch(`${API_URL}/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': this.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: anonymizedText }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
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

    const result: unknown = JSON.parse(answerText);
    if (!this.isSimplificationResult(result)) {
      throw new Error(`${model} devolveu um JSON fora do formato esperado`);
    }
    result.citizenTranslation = this.normalizeLineBreaks(
      result.citizenTranslation,
    );
    return result;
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

  private normalizeLineBreaks(text: string): string {
    return text.replaceAll('\\n', '\n');
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
