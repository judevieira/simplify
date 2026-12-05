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

  // Formatos vistos em documentos reais que a primeira versão deixava passar (RNF-12).
  it.each([
    ['CPF 529.982.247.25', 'CPF [DADO_PESSOAL_1]'],
    ['CPF: 453 178 287 91', 'CPF: [DADO_PESSOAL_1]'],
    ['CNPJ nº 33.456.789.0001-12', 'CNPJ nº [DADO_PESSOAL_1]'],
    ['Tel. (21) 2555 1234', 'Tel. [DADO_PESSOAL_1]'],
    ['Celular 11 98765-4320', 'Celular [DADO_PESSOAL_1]'],
    ['Contato: +55 11 98765-4327', 'Contato: [DADO_PESSOAL_1]'],
    ['Telefone: +55 (61) 3333-4444', 'Telefone: [DADO_PESSOAL_1]'],
    ['Celular (51) 9 9876-5432', 'Celular [DADO_PESSOAL_1]'],
    ['SAC 0800 000 0333', 'SAC [DADO_PESSOAL_1]'],
    ['CEP 88015200', 'CEP [DADO_PESSOAL_1]'],
    ['RG 1.234.567 SSP/SC', 'RG [DADO_PESSOAL_1] SSP/SC'],
    ['identidade MG-12.345.678', 'identidade [DADO_PESSOAL_1]'],
    ['RG nº 1098765432 SSP/RS', 'RG nº [DADO_PESSOAL_1] SSP/RS'],
    ['RG 7654321, IFP/RJ', 'RG [DADO_PESSOAL_1], IFP/RJ'],
  ])('troca "%s"', (input, expected) => {
    expect(new Anonymizer().anonymize(input)).toBe(expected);
  });

  it('não mexe em valores, datas, número de processo e cláusulas', () => {
    const text =
      'Multa de R$ 1.500,00 até 25/09/2026, processo 0001234-56.2024.8.26.0100, cláusula 4.';

    expect(new Anonymizer().anonymize(text)).toBe(text);
  });

  it('número de 7 ou 8 dígitos sem "RG" ou "CEP" antes não é tocado', () => {
    const text =
      'Protocolo 12345678, matrícula 7654321, nos anos de 2025 e 2026.';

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
