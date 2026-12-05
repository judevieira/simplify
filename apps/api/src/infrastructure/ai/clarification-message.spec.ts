import { buildClarificationMessage } from './clarification-message';

describe('buildClarificationMessage', () => {
  it('numera os documentos na ordem e mostra o título de cada um', () => {
    const message = buildClarificationMessage({
      documents: [
        {
          title: 'Contrato de aluguel',
          text: 'Cláusula 1. O locatário pagará.',
        },
        { title: 'Notificação de atraso', text: 'Fica notificado.' },
      ],
      history: [],
      question: 'quem é o locatário?',
    });

    expect(message).toContain(
      '<documento numero="1" titulo="Contrato de aluguel">\nCláusula 1. O locatário pagará.\n</documento>',
    );
    expect(message).toContain(
      '<documento numero="2" titulo="Notificação de atraso">',
    );
    expect(message.indexOf('numero="1"')).toBeLessThan(
      message.indexOf('numero="2"'),
    );
  });

  it('coloca o histórico em ordem e a pergunta atual por último', () => {
    const message = buildClarificationMessage({
      documents: [{ title: 'Contrato', text: 'Texto.' }],
      history: [
        { question: 'o que é fiador?', answer: 'É quem garante.' },
        { question: 'e o locador?', answer: 'É o dono.' },
      ],
      question: 'e ele paga o quê?',
    });

    expect(message).toContain(
      '<troca>\n<pergunta>o que é fiador?</pergunta>\n<resposta>É quem garante.</resposta>\n</troca>',
    );
    expect(message.indexOf('o que é fiador?')).toBeLessThan(
      message.indexOf('e o locador?'),
    );
    expect(message.endsWith('<pergunta>e ele paga o quê?</pergunta>')).toBe(
      true,
    );
  });

  it('mantém a seção da conversa anterior mesmo vazia', () => {
    const message = buildClarificationMessage({
      documents: [{ title: 'Contrato', text: 'Texto.' }],
      history: [],
      question: 'o que é multa?',
    });

    expect(message).toContain('<conversa_anterior>\n\n</conversa_anterior>');
  });
});
