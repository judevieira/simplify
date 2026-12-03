import { PersonalDataRestorer } from './personal-data-restorer';

describe('PersonalDataRestorer', () => {
  it('troca cada marcador pelo dado original, sem confundir 1 com 10', () => {
    const restorer = new PersonalDataRestorer({
      '[DADO_PESSOAL_1]': '538.294.176-03',
      '[DADO_PESSOAL_10]': 'maria@email.com',
    });

    expect(
      restorer.restoreText('CPF [DADO_PESSOAL_1], e-mail [DADO_PESSOAL_10].'),
    ).toBe('CPF 538.294.176-03, e-mail maria@email.com.');
  });

  it('restaura todos os campos do resultado e mantém o assunto', () => {
    const restorer = new PersonalDataRestorer({
      '[DADO_PESSOAL_1]': '538.294.176-03',
    });

    const result = restorer.restoreResult({
      isJuridico: true,
      citizenTranslation: 'CPF [DADO_PESSOAL_1].',
      executiveSummary: 'Para [DADO_PESSOAL_1].',
      actionsAndDeadlines: [
        { description: 'Pagar [DADO_PESSOAL_1]', deadline: '5 dias' },
      ],
      glossary: [{ term: 'Termo', definition: 'De [DADO_PESSOAL_1]' }],
      subject: 'Cobrança',
    });

    expect(JSON.stringify(result)).not.toContain('[DADO_PESSOAL_1]');
    expect(result.actionsAndDeadlines[0].description).toBe(
      'Pagar 538.294.176-03',
    );
    expect(result.subject).toBe('Cobrança');
  });
});
