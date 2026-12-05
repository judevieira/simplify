import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { simplification } from '../../testing/fakes';
import { Composer, ComposerMode } from './composer';
import { SimplificationCard } from './simplification-card';
import { SimplificationReply } from './thread';

@Component({
  imports: [Composer],
  template: `<app-composer
    [mode]="mode()"
    [canSwitchMode]="canSwitch()"
    [busy]="busy()"
    (sendText)="texts.push($event)"
    (sendFile)="files.push($event)"
    (toggleMode)="toggles = toggles + 1"
  />`,
})
class ComposerHost {
  mode = signal<ComposerMode>('document');
  canSwitch = signal(false);
  busy = signal(false);
  texts: string[] = [];
  files: File[] = [];
  toggles = 0;
}

describe('Composer', () => {
  let fixture: ComponentFixture<ComposerHost>;
  let host: ComposerHost;
  let page: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(ComposerHost);
    host = fixture.componentInstance;
    page = fixture.nativeElement;
    await fixture.whenStable();
  });

  const textarea = () => page.querySelector('textarea')!;
  async function type(value: string) {
    textarea().value = value;
    textarea().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }
  const pressEnter = () =>
    textarea().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }));

  it('envia o texto sem espaços sobrando e limpa a caixa', async () => {
    await type('  Cláusula 1  ');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(host.texts).toEqual(['Cláusula 1']);
    expect(textarea().value).toBe('');
  });

  it('não envia texto vazio', async () => {
    await type('   ');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(host.texts).toEqual([]);
  });

  it('no modo documento, Enter não envia (o documento pode ter várias linhas)', async () => {
    await type('linha 1');
    pressEnter();
    expect(host.texts).toEqual([]);
  });

  it('no modo pergunta, Enter envia', async () => {
    host.mode.set('question');
    await fixture.whenStable();
    await type('o que é fiador?');
    pressEnter();
    expect(host.texts).toEqual(['o que é fiador?']);
    expect(textarea().placeholder).toContain('Pergunte');
  });

  it('arquivo inválido mostra o motivo e não é enviado', async () => {
    const input = page.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'planilha.xlsx')] });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(host.files).toEqual([]);
    expect(page.querySelector('[role="alert"]')?.textContent).toContain('PDF, DOCX, JPG ou PNG');
  });

  it('arquivo válido é enviado', async () => {
    const input = page.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [new File(['x'], 'contrato.pdf')] });
    input.dispatchEvent(new Event('change'));
    expect(host.files.map((file) => file.name)).toEqual(['contrato.pdf']);
  });

  it('mostra o botão de trocar de modo só quando pode', async () => {
    expect(page.querySelector('.mode-chip')).toBeNull();
    host.canSwitch.set(true);
    host.mode.set('question');
    await fixture.whenStable();

    const chip = page.querySelector<HTMLButtonElement>('.mode-chip')!;
    expect(chip.textContent).toContain('Colar novo documento');
    chip.click();
    expect(host.toggles).toBe(1);
  });

  it('ocupado: botão de enviar desligado', async () => {
    host.busy.set(true);
    await type('texto');
    expect(page.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
  });
});

describe('SimplificationCard', () => {
  async function render(reply: SimplificationReply) {
    const fixture = TestBed.createComponent(SimplificationCard);
    fixture.componentRef.setInput('reply', reply);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  const reply = (documentId: string | null = 'doc-1'): SimplificationReply => ({
    kind: 'simplification',
    documentId,
    feedback: null,
    ...simplification('Você paga até o dia 5.\nSe atrasar, paga multa.'),
  });

  it('mostra as 4 seções, com o glossário fechado', async () => {
    const { page } = await render(reply());
    const headings = [...page.querySelectorAll('h2, h3')].map((h) => h.textContent?.trim());
    expect(headings).toEqual(['Tradução Cidadã Direta', 'Resumo', 'Ações e Prazos']);
    expect(page.querySelector('.translation')?.textContent).toContain('Você paga até o dia 5.');
    expect(page.querySelector('.deadline')?.textContent).toContain('dia 5');

    const glossary = page.querySelector('details')!;
    expect(glossary.open).toBe(false);
    expect(glossary.textContent).toContain('Glossário (1 termo)');
  });

  it('mostra o aviso de IA e as métricas', async () => {
    const { page } = await render(reply());
    expect(page.textContent).toContain('gerado por inteligência artificial');
    expect(page.querySelector('.metrics')?.textContent).toContain('31 → 59');
    expect(page.querySelector('.metrics')?.textContent).toContain('2.900 → 1.200');
  });

  it('sem conta não mostra a avaliação', async () => {
    const { page } = await render(reply(null));
    expect(page.querySelector('.feedback')).toBeNull();
  });

  it('com conta, os botões avisam a avaliação e marcam a escolhida', async () => {
    const { fixture, page } = await render({ ...reply(), feedback: false });
    const ratings: boolean[] = [];
    fixture.componentInstance.rate.subscribe((value) => ratings.push(value));

    const [up, down] = page.querySelectorAll<HTMLButtonElement>('.feedback button');
    expect(down.getAttribute('aria-pressed')).toBe('true');
    up.click();
    expect(ratings).toEqual([true]);
  });
});
