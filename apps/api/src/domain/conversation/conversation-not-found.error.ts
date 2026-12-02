export class ConversationNotFoundError extends Error {
  constructor() {
    super('Conversa não encontrada.');
    this.name = 'ConversationNotFoundError';
  }
}
