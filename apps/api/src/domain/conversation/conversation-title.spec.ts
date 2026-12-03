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

const DATE = new Date('2026-12-02T15:00:00Z');

describe('ConversationTitle.fromSubject', () => {
  it('usa o assunto, sem espaços nas pontas', () => {
    expect(ConversationTitle.fromSubject('  Contrato de aluguel ', DATE)).toBe(
      'Contrato de aluguel',
    );
  });

  it.each([undefined, '', '   '])(
    'usa a data quando o assunto é %p',
    (subject) => {
      expect(ConversationTitle.fromSubject(subject, DATE)).toBe(
        'Documento de 02/12/2026',
      );
    },
  );

  it('usa a data quando o assunto tem dado pessoal', () => {
    expect(
      ConversationTitle.fromSubject('Processo de [DADO_PESSOAL_1]', DATE),
    ).toBe('Documento de 02/12/2026');
  });

  it('corta assuntos maiores que o limite', () => {
    const title = ConversationTitle.fromSubject('a'.repeat(150), DATE);

    expect(title).toHaveLength(ConversationTitle.MAX_LENGTH);
  });

  it('usa a data do Brasil, não a do servidor em UTC', () => {
    const lateNightInBrazil = new Date('2026-12-03T01:00:00Z');

    expect(ConversationTitle.fromSubject('', lateNightInBrazil)).toBe(
      'Documento de 02/12/2026',
    );
  });
});
