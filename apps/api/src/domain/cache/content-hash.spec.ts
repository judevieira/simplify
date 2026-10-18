import { Anonymizer } from '../anonymization/anonymizer';
import { ContentHash } from './content-hash';

describe('ContentHash', () => {
  it('gera o mesmo hash para o mesmo texto', () => {
    expect(ContentHash.compute('cláusula 4')).toBe(
      ContentHash.compute('cláusula 4'),
    );
  });

  it('gera hashes diferentes para textos diferentes', () => {
    expect(ContentHash.compute('cláusula 4')).not.toBe(
      ContentHash.compute('cláusula 5'),
    );
  });

  it('ignora diferenças de espaços e quebras de linha', () => {
    expect(ContentHash.compute('  multa   de\n10%  ')).toBe(
      ContentHash.compute('multa de 10%'),
    );
  });

  it('gera o mesmo hash para documentos iguais com dados pessoais diferentes', () => {
    const a = new Anonymizer().anonymize(
      'Locatário CPF 111.111.111-11, e-mail ana@gmail.com',
    );
    const b = new Anonymizer().anonymize(
      'Locatário CPF 222.222.222-22, e-mail bia@gmail.com',
    );

    expect(ContentHash.compute(a)).toBe(ContentHash.compute(b));
  });
});
