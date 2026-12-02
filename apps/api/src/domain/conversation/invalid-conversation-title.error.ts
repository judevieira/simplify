export class InvalidConversationTitleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidConversationTitleError';
  }
}
