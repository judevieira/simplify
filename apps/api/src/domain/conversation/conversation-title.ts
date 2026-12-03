import { InvalidConversationTitleError } from './invalid-conversation-title.error';

export class ConversationTitle {
  static readonly MAX_LENGTH = 100;

  static normalize(title: string): string {
    const normalized = title.trim();
    if (normalized === '' || normalized.length > ConversationTitle.MAX_LENGTH) {
      throw new InvalidConversationTitleError(
        `O nome da conversa deve ter entre 1 e ${ConversationTitle.MAX_LENGTH} caracteres.`,
      );
    }
    return normalized;
  }

  static fromSubject(subject: string | undefined, date: Date): string {
    const trimmed = subject?.trim() ?? '';
    if (trimmed === '' || trimmed.includes('[DADO_PESSOAL_')) {
      const day = date.toLocaleDateString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
      });
      return `Documento de ${day}`;
    }
    return trimmed.slice(0, ConversationTitle.MAX_LENGTH).trim();
  }
}
