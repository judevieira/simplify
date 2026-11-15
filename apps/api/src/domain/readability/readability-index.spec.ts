import { ReadabilityIndex } from './readability-index';

describe('ReadabilityIndex', () => {
  describe('compute', () => {
    it('aplica a fórmula de Flesch adaptada ao português', () => {
      // 3 palavras, 1 frase, 5 sílabas (o / ga-to / co-meu)
      // 248,835 - 1,015 x 3 - 84,6 x (5 / 3) = 104,79
      expect(ReadabilityIndex.compute('O gato comeu.')).toBeCloseTo(104.79, 2);
    });

    it('dá nota menor para o texto jurídico do que para a versão simples', () => {
      const juridico =
        'Fica o notificado intimado a purgar a mora mediante o pagamento ' +
        'integral do débito atualizado, sob pena de resolução contratual.';
      const simples = 'Você deve pagar o que está atrasado. O prazo é curto.';

      expect(ReadabilityIndex.compute(juridico)).toBeLessThan(
        ReadabilityIndex.compute(simples) as number,
      );
    });

    it('retorna null quando o texto não tem palavras', () => {
      expect(ReadabilityIndex.compute('   ')).toBeNull();
    });

    it('retorna null quando o texto só tem números', () => {
      expect(ReadabilityIndex.compute('538.294.176-03')).toBeNull();
    });

    it('não deixa números de CPF e prazos mexerem na nota', () => {
      expect(
        ReadabilityIndex.compute('O CPF 538.294.176-03 tem prazo de 15 dias.'),
      ).toBeCloseTo(ReadabilityIndex.compute('O CPF tem prazo de dias.')!, 5);
    });
  });

  describe('countWords', () => {
    it('conta as palavras de uma frase simples', () => {
      expect(ReadabilityIndex.countWords('O inquilino deve pagar.')).toBe(4);
    });

    it('conta palavras com acento e cedilha', () => {
      expect(
        ReadabilityIndex.countWords('Notificação extrajudicial é cobrança'),
      ).toBe(4);
    });

    it('retorna zero para texto vazio', () => {
      expect(ReadabilityIndex.countWords('   ')).toBe(0);
    });

    it('não conta números como palavras', () => {
      expect(ReadabilityIndex.countWords('Pague R$ 2.400,00 em 15 dias')).toBe(
        4,
      );
    });

    it('conta siglas como palavras', () => {
      expect(ReadabilityIndex.countWords('Informe o CPF')).toBe(3);
    });
  });

  describe('countSentences', () => {
    it('conta frases terminadas em ponto, exclamação ou interrogação', () => {
      expect(
        ReadabilityIndex.countSentences(
          'O inquilino deve pagar. Ele vai? Sim!',
        ),
      ).toBe(3);
    });

    it('não quebra a frase no ponto de milhar de um valor', () => {
      expect(
        ReadabilityIndex.countSentences('A dívida é de R$ 2.400,00 por mês.'),
      ).toBe(1);
    });

    it('não conta a numeração de itens como frase', () => {
      expect(ReadabilityIndex.countSentences('1. Pagar o aluguel.')).toBe(1);
    });

    it('conta a última frase mesmo sem ponto final', () => {
      expect(
        ReadabilityIndex.countSentences('O prazo é curto. Pague logo'),
      ).toBe(2);
    });

    it('retorna zero para texto vazio', () => {
      expect(ReadabilityIndex.countSentences('   ')).toBe(0);
    });
  });

  describe('countSyllables', () => {
    it('conta uma sílaba por grupo de vogais', () => {
      expect(ReadabilityIndex.countSyllables('casa')).toBe(2);
      expect(ReadabilityIndex.countSyllables('pagar')).toBe(2);
    });

    it('trata vogais vizinhas como uma sílaba só (ditongo)', () => {
      expect(ReadabilityIndex.countSyllables('inquilino')).toBe(4);
      expect(ReadabilityIndex.countSyllables('notificação')).toBe(5);
    });

    it('separa a vogal acentuada da anterior (hiato)', () => {
      expect(ReadabilityIndex.countSyllables('saída')).toBe(3);
      expect(ReadabilityIndex.countSyllables('juízo')).toBe(3);
    });

    it('ignora maiúsculas', () => {
      expect(ReadabilityIndex.countSyllables('NOTIFICAÇÃO')).toBe(5);
    });

    it('conta pelo menos uma sílaba para palavras sem vogal, como siglas', () => {
      expect(ReadabilityIndex.countSyllables('CPF')).toBe(1);
    });
  });
});
