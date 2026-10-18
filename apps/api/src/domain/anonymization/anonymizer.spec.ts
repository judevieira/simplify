import { Anonymizer } from './anonymizer';

describe('Anonymizer', () => {
  it('troca CPF por marcador', () => {
    const anonymizer = new Anonymizer();

    const result = anonymizer.anonymize('CPF nº 123.456.789-00');

    expect(result).toBe('CPF nº [DADO_PESSOAL_1]');
    expect(anonymizer.getReplacements().get('[DADO_PESSOAL_1]')).toBe(
      '123.456.789-00',
    );
  });

  it('usa o mesmo marcador para o mesmo CPF repetido', () => {
    const anonymizer = new Anonymizer();

    const result = anonymizer.anonymize(
      '123.456.789-00 e de novo 123.456.789-00',
    );

    expect(result).toBe('[DADO_PESSOAL_1] e de novo [DADO_PESSOAL_1]');
  });

  it('gera o mesmo texto para documentos iguais com CPFs diferentes', () => {
    const a = new Anonymizer().anonymize('Locatário CPF 111.111.111-11');
    const b = new Anonymizer().anonymize('Locatário CPF 222.222.222-22');

    expect(a).toBe(b);
  });

  it('troca CPF e e-mail por marcadores diferentes', () => {
    const anonymizer = new Anonymizer();

    const result = anonymizer.anonymize(
      'CPF 123.456.789-00, e-mail joao@gmail.com',
    );

    expect(result).toBe('CPF [DADO_PESSOAL_2], e-mail [DADO_PESSOAL_1]');
  });

  it.each([
    ['CNPJ 12.345.678/0001-90', 'CNPJ [DADO_PESSOAL_1]'],
    ['CNPJ 12345678000190', 'CNPJ [DADO_PESSOAL_1]'],
    ['CPF 12345678900', 'CPF [DADO_PESSOAL_1]'],
    ['RG 12.345.678-9', 'RG [DADO_PESSOAL_1]'],
    ['RG 12.345.678-X', 'RG [DADO_PESSOAL_1]'],
    ['CEP 01310-100', 'CEP [DADO_PESSOAL_1]'],
    ['CEP 01.310-100', 'CEP [DADO_PESSOAL_1]'],
    ['Tel (11) 98765-4321', 'Tel [DADO_PESSOAL_1]'],
    ['Tel 98765-4321', 'Tel [DADO_PESSOAL_1]'],
    ['Tel 3456-7890', 'Tel [DADO_PESSOAL_1]'],
    ['e-mail joao.12345678900@gmail.com', 'e-mail [DADO_PESSOAL_1]'],
  ])('troca "%s"', (input, expected) => {
    expect(new Anonymizer().anonymize(input)).toBe(expected);
  });

  it('não mexe em valores, datas, número de processo e cláusulas', () => {
    const text =
      'Multa de R$ 1.500,00 até 25/09/2026, processo 0001234-56.2024.8.26.0100, cláusula 4.';

    expect(new Anonymizer().anonymize(text)).toBe(text);
  });

  it('restore devolve o texto original com todos os tipos', () => {
    const anonymizer = new Anonymizer();
    const original =
      'CPF 123.456.789-00, RG 12.345.678-9, CNPJ 12.345.678/0001-90, ' +
      'CEP 01310-100, tel (11) 98765-4321, e-mail joao@gmail.com.';

    const anonymized = anonymizer.anonymize(original);

    expect(anonymizer.restore(anonymized)).toBe(original);
  });
});
