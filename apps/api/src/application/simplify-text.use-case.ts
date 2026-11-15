import { Injectable } from '@nestjs/common';
import {
  AI_DISCLAIMER,
  SimplificationMetrics,
  SimplificationResponse,
  SimplificationResult,
} from '@simplify/shared';
import { AIEngineStrategy } from '../domain/ai/ai-engine.strategy';
import { Anonymizer } from '../domain/anonymization/anonymizer';
import { ContentHash } from '../domain/cache/content-hash';
import { TranslationCacheRepository } from '../domain/cache/translation-cache.repository';
import { CharacterCounter } from '../domain/metrics/character-counter';
import { ReadabilityIndex } from '../domain/readability/readability-index';
import { InputReadability } from '../domain/validation/input-readability';
import { NonLegalContentError } from '../domain/validation/non-legal-content.error';
import { UnreadableInputError } from '../domain/validation/unreadable-input.error';

@Injectable()
export class SimplifyTextUseCase {
  constructor(
    private readonly aiEngine: AIEngineStrategy,
    private readonly cache: TranslationCacheRepository,
  ) {}

  async execute(text: string): Promise<SimplificationResponse> {
    if (!InputReadability.isReadable(text)) {
      throw new UnreadableInputError();
    }

    const anonymizer = new Anonymizer();
    const anonymizedText = anonymizer.anonymize(text);
    const anonymizedResult = await this.findOrSimplify(anonymizedText);
    const result = this.restorePersonalData(anonymizedResult, anonymizer);

    return {
      result,
      metrics: this.computeMetrics(text, result),
      aiDisclaimer: AI_DISCLAIMER,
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

  private async findOrSimplify(
    anonymizedText: string,
  ): Promise<SimplificationResult> {
    const contentHash = ContentHash.compute(anonymizedText);

    const cached = await this.cache.findValidByHash(contentHash);
    if (cached !== null) {
      return cached;
    }

    const result = await this.aiEngine.simplify(anonymizedText);
    if (!result.isJuridico) {
      throw new NonLegalContentError();
    }

    await this.cache.save(contentHash, anonymizedText, result);
    return result;
  }

  private restorePersonalData(
    result: SimplificationResult,
    anonymizer: Anonymizer,
  ): SimplificationResult {
    return {
      isJuridico: result.isJuridico,
      citizenTranslation: anonymizer.restore(result.citizenTranslation),
      executiveSummary: anonymizer.restore(result.executiveSummary),
      actionsAndDeadlines: result.actionsAndDeadlines.map((action) => ({
        description: anonymizer.restore(action.description),
        deadline:
          action.deadline === undefined
            ? undefined
            : anonymizer.restore(action.deadline),
      })),
      glossary: result.glossary.map((entry) => ({
        term: anonymizer.restore(entry.term),
        definition: anonymizer.restore(entry.definition),
      })),
    };
  }
}
