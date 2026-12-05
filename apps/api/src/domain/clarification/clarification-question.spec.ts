import { ClarificationQuestion } from './clarification-question';
import { InvalidQuestionError } from './invalid-question.error';

describe('ClarificationQuestion', () => {
  it('tira os espaços das pontas', () => {
    expect(ClarificationQuestion.normalize('  o que é fiador?  ')).toBe(
      'o que é fiador?',
    );
  });

  it('recusa pergunta vazia ou só com espaços', () => {
    expect(() => ClarificationQuestion.normalize('   ')).toThrow(
      InvalidQuestionError,
    );
  });

  it('aceita o tamanho máximo e recusa um caractere a mais', () => {
    const max = 'a'.repeat(ClarificationQuestion.MAX_LENGTH);

    expect(ClarificationQuestion.normalize(max)).toBe(max);
    expect(() => ClarificationQuestion.normalize(max + 'a')).toThrow(
      InvalidQuestionError,
    );
  });
});
