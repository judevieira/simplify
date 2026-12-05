import { Injectable } from '@nestjs/common';
import {
  AI_DISCLAIMER,
  SimplificationMetrics,
  SimplificationResponse,
  SimplificationResult,
} from '@simplify/shared';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { Anonymizer } from '../domain/anonymization/anonymizer';
import { PersonalDataRestorer } from '../domain/anonymization/personal-data-restorer';
import { ContentHash } from '../domain/cache/content-hash';
import { TranslationCacheRepository } from '../domain/cache/translation-cache.repository';
import { CharacterCounter } from '../domain/metrics/character-counter';
import { ReadabilityIndex } from '../domain/readability/readability-index';
import { InputReadability } from '../domain/validation/input-readability';
import { NonLegalContentError } from '../domain/validation/non-legal-content.error';
import { UnreadableInputError } from '../domain/validation/unreadable-input.error';
import { SimplificationOutcome } from './simplification-outcome';

@Injectable()
export class SimplifyTextUseCase {
  constructor(
    private readonly aiEngine: AIEngineStrategy,
    private readonly cache: TranslationCacheRepository,
  ) {}

  async execute(text: string): Promise<SimplificationResponse> {
    const outcome = await this.executeWithHistory(text);
    return outcome.response;
  }

  async executeWithHistory(text: string): Promise<SimplificationOutcome> {
    if (!InputReadability.isReadable(text)) {
      throw new UnreadableInputError();
    }

    const anonymizer = new Anonymizer();
    const anonymizedText = anonymizer.anonymize(text);
    const simplified = await this.findOrSimplify(anonymizedText);
    const replacements = Object.fromEntries(anonymizer.getReplacements());
    const result = new PersonalDataRestorer(replacements).restoreResult(
      simplified.result,
    );

    return {
      response: {
        result,
        metrics: this.computeMetrics(text, result),
        aiDisclaimer: AI_DISCLAIMER,
      },
      history: {
        anonymizedSourceText: anonymizedText,
        anonymizedResult: simplified.result,
        replacements,
        wasCacheHit: simplified.wasCacheHit,
        processingTimeMs: simplified.processingTimeMs,
      },
    };
  }

  private computeMetrics(
    originalText: string,
    result: SimplificationResult,
  ): SimplificationMetrics {
    const simplifiedText = result.citizenTranslation;
    return {
      originalChars: CharacterCounter.count(originalText),
      simplifiedChars: CharacterCounter.count(simplifiedText),
      originalReadability: ReadabilityIndex.compute(originalText),
      simplifiedReadability: ReadabilityIndex.compute(simplifiedText),
    };
  }

  private async findOrSimplify(anonymizedText: string): Promise<{
    result: SimplificationResult;
    wasCacheHit: boolean;
    processingTimeMs: number | null;
  }> {
    const contentHash = ContentHash.compute(anonymizedText);

    const cached = await this.cache.findValidByHash(contentHash);
    if (cached !== null) {
      return { result: cached, wasCacheHit: true, processingTimeMs: null };
    }

    const startedAt = performance.now();
    const { result, fromFallback } =
      await this.aiEngine.simplify(anonymizedText);
    const processingTimeMs = Math.round(performance.now() - startedAt);
    if (!result.isJuridico) {
      throw new NonLegalContentError();
    }

    // Resposta do modelo reserva não vai para o cache: um erro dele não deve
    // se repetir para quem mandar o mesmo texto (RN-04 continua valendo para
    // as respostas do modelo principal).
    if (!fromFallback) {
      await this.cache.save(contentHash, anonymizedText, result);
    }
    return { result, wasCacheHit: false, processingTimeMs };
  }
}
