import { ScannedPageLimit } from './scanned-page-limit';
import { TooManyScannedPagesError } from './too-many-scanned-pages.error';

describe('ScannedPageLimit', () => {
  it('aceita documento sem páginas escaneadas', () => {
    expect(() => ScannedPageLimit.check(0)).not.toThrow();
  });

  it('aceita exatamente o limite de páginas escaneadas', () => {
    expect(() =>
      ScannedPageLimit.check(ScannedPageLimit.MAX_PAGES),
    ).not.toThrow();
  });

  it('recusa uma página escaneada acima do limite', () => {
    expect(() =>
      ScannedPageLimit.check(ScannedPageLimit.MAX_PAGES + 1),
    ).toThrow(TooManyScannedPagesError);
  });

  it('informa o limite na mensagem', () => {
    expect(() =>
      ScannedPageLimit.check(ScannedPageLimit.MAX_PAGES + 1),
    ).toThrow(`mais de ${ScannedPageLimit.MAX_PAGES} páginas escaneadas`);
  });
});
