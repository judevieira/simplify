export class EmptyConversationError extends Error {
  constructor() {
    super('Envie um documento nesta conversa antes de fazer perguntas.');
    this.name = 'EmptyConversationError';
  }
}
