export class InvalidQuestionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidQuestionError';
  }
}
