import { CharacterCounter } from './character-counter';

describe('CharacterCounter', () => {
  it('conta letras, espaços e pontuação', () => {
    expect(CharacterCounter.count('O inquilino deve pagar.')).toBe(23);
  });

  it('conta letras acentuadas como um caractere só', () => {
    expect(CharacterCounter.count('ação')).toBe(4);
  });

  it('trata espaços repetidos e quebras de linha como um espaço só', () => {
    expect(CharacterCounter.count('  O\n\n   inquilino  ')).toBe(11);
  });

  it('retorna zero para texto vazio', () => {
    expect(CharacterCounter.count('   ')).toBe(0);
  });
});
