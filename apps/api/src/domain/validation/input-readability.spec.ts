import { InputReadability } from './input-readability';

describe('InputReadability', () => {
  it('recusa texto vazio', () => {
    expect(InputReadability.isReadable('')).toBe(false);
  });

  it('recusa texto só com espaços e quebras de linha', () => {
    expect(InputReadability.isReadable('   \n\t  ')).toBe(false);
  });

  it('recusa sequência de letras aleatórias', () => {
    expect(InputReadability.isReadable('asdkjhaskd kjhasd')).toBe(false);
  });

  it('recusa texto só com números e símbolos', () => {
    expect(InputReadability.isReadable('123 456 !!! ###')).toBe(false);
  });

  it('aceita trecho jurídico curto', () => {
    expect(
      InputReadability.isReadable(
        'O prazo para contestação é de 15 dias úteis.',
      ),
    ).toBe(true);
  });

  it('aceita texto em maiúsculas', () => {
    expect(InputReadability.isReadable('FICA O RÉU CONDENADO')).toBe(true);
  });

  it('aceita texto não jurídico legível (quem barra é a IA)', () => {
    expect(InputReadability.isReadable('mandei o contrato ontem para')).toBe(
      true,
    );
  });
});
