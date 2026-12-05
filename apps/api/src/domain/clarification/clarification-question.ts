import { InvalidQuestionError } from './invalid-question.error';

export class ClarificationQuestion {
  static readonly MAX_LENGTH = 500;

  static normalize(question: string): string {
    const normalized = question.trim();
    if (
      normalized === '' ||
      normalized.length > ClarificationQuestion.MAX_LENGTH
    ) {
      throw new InvalidQuestionError(
        `A pergunta deve ter entre 1 e ${ClarificationQuestion.MAX_LENGTH} caracteres.`,
      );
    }
    return normalized;
  }
}
