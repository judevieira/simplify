import { ConversationTitle } from './conversation-title';
import { InvalidConversationTitleError } from './invalid-conversation-title.error';

describe('ConversationTitle', () => {
  it('recusa título vazio', () => {
    expect(() => ConversationTitle.normalize('')).toThrow(
      InvalidConversationTitleError,
    );
  });

  it('recusa título só com espaços', () => {
    expect(() => ConversationTitle.normalize('   ')).toThrow(
      'O nome da conversa deve ter entre 1 e 100 caracteres.',
    );
  });

  it('recusa título com mais de 100 caracteres', () => {
    expect(() => ConversationTitle.normalize('a'.repeat(101))).toThrow(
      InvalidConversationTitleError,
    );
  });

  it('aceita título com exatamente 100 caracteres', () => {
    expect(ConversationTitle.normalize('a'.repeat(100))).toHaveLength(100);
  });

  it('remove espaços das pontas', () => {
    expect(ConversationTitle.normalize('  Contrato do aluguel ')).toBe(
      'Contrato do aluguel',
    );
  });
});
