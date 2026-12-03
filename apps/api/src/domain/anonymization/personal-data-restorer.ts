import { SimplificationResult } from '@simplify/shared';

export class PersonalDataRestorer {
  constructor(private readonly replacements: Record<string, string>) {}

  restoreText(text: string): string {
    let result = text;
    for (const [marker, original] of Object.entries(this.replacements)) {
      result = result.split(marker).join(original);
    }
    return result;
  }

  restoreResult(result: SimplificationResult): SimplificationResult {
    return {
      isJuridico: result.isJuridico,
      citizenTranslation: this.restoreText(result.citizenTranslation),
      executiveSummary: this.restoreText(result.executiveSummary),
      actionsAndDeadlines: result.actionsAndDeadlines.map((action) => ({
        description: this.restoreText(action.description),
        deadline:
          action.deadline === undefined
            ? undefined
            : this.restoreText(action.deadline),
      })),
      glossary: result.glossary.map((entry) => ({
        term: this.restoreText(entry.term),
        definition: this.restoreText(entry.definition),
      })),
      subject: result.subject,
    };
  }
}
