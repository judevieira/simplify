/**
 * RNF-12: mede o recall do Anonymizer sobre os 6 tipos da RN-10.
 *
 * Duas bases:
 *  - corpus: os 12 documentos de experimentos/corpus, com gabarito em corpus-gabarito.json;
 *  - variacoes: variacoes.txt, com formatos de documentos reais marcados como {{TIPO|valor}}.
 *
 * Critério: um dado conta como detectado só se TODOS os seus dígitos (ou, no e-mail, todos
 * os caracteres) ficaram cobertos por trechos que o Anonymizer trocou por marcador.
 * Cobertura parcial (ex.: só o número do telefone, sem o DDD) é contada à parte e NÃO
 * entra no recall.
 *
 * Rodar a partir de apps/api:
 *   node -r ts-node/register/transpile-only ../../experimentos/pii/medir-recall.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Anonymizer } from '../../apps/api/src/domain/anonymization/anonymizer';

type Tipo = 'CPF' | 'CNPJ' | 'RG' | 'CEP' | 'TELEFONE' | 'EMAIL';
const TIPOS: Tipo[] = ['CPF', 'CNPJ', 'RG', 'CEP', 'TELEFONE', 'EMAIL'];

interface Gold {
  base: string;
  documento: string;
  tipo: Tipo;
  valor: string;
}

type Situacao = 'detectado' | 'parcial' | 'perdido';

const DIR = __dirname;
const CORPUS = join(DIR, '..', 'corpus');

/** Posições do texto original que o Anonymizer trocou por marcador. */
function coveredPositions(text: string): { covered: boolean[]; detected: string[] } {
  const anonymizer = new Anonymizer();
  anonymizer.anonymize(text);
  const detected = [...anonymizer.getReplacements().values()];
  const covered = new Array<boolean>(text.length).fill(false);
  for (const value of detected) {
    let from = text.indexOf(value);
    while (from !== -1) {
      for (let i = from; i < from + value.length; i++) covered[i] = true;
      from = text.indexOf(value, from + 1);
    }
  }
  return { covered, detected };
}

/** Caracteres que precisam sumir: os dígitos (e o X do RG), ou o e-mail inteiro. */
function mustHide(tipo: Tipo, char: string): boolean {
  return tipo === 'EMAIL' ? true : /[0-9Xx]/.test(char);
}

function classify(text: string, covered: boolean[], gold: Gold): Situacao {
  const start = text.indexOf(gold.valor);
  if (start === -1) throw new Error(`Gabarito não encontrado no texto: ${gold.documento} ${gold.valor}`);
  let needed = 0;
  let hidden = 0;
  for (let i = start; i < start + gold.valor.length; i++) {
    if (!mustHide(gold.tipo, text[i])) continue;
    needed++;
    if (covered[i]) hidden++;
  }
  if (hidden === needed) return 'detectado';
  return hidden > 0 ? 'parcial' : 'perdido';
}

/** Trechos trocados que não correspondem a nenhum dado do gabarito. */
function falsePositives(text: string, detected: string[], golds: Gold[]): string[] {
  return detected.filter(
    (value) => !golds.some((gold) => gold.valor.includes(value) || value.includes(gold.valor)),
  );
}

const resultados: (Gold & { situacao: Situacao })[] = [];
const falsosPositivos: { base: string; documento: string; trecho: string }[] = [];

// Base 1: corpus
const gabarito = JSON.parse(readFileSync(join(DIR, 'corpus-gabarito.json'), 'utf8')) as Record<
  string,
  { tipo: Tipo; valor: string }[] | string
>;
for (const [documento, itens] of Object.entries(gabarito)) {
  if (documento.startsWith('_') || typeof itens === 'string') continue;
  const text = readFileSync(join(CORPUS, `${documento}.txt`), 'utf8');
  const golds = itens.map((item) => ({ base: 'corpus', documento, ...item }));
  const { covered, detected } = coveredPositions(text);
  for (const gold of golds) resultados.push({ ...gold, situacao: classify(text, covered, gold) });
  for (const trecho of falsePositives(text, detected, golds)) falsosPositivos.push({ base: 'corpus', documento, trecho });
}

// Bases 2 e 3: arquivos com as marcações {{TIPO|valor}}, retiradas antes de anonimizar.
//  - variacoes: usada para ajustar as regex;
//  - validacao: escrita antes do ajuste e nunca usada para ajustar (é a medida que vale).
for (const base of ['variacoes', 'validacao']) {
  const documento = `${base}.txt`;
  const tagged = readFileSync(join(DIR, documento), 'utf8');
  const golds: Gold[] = [];
  const plain = tagged.replace(/\{\{(\w+)\|([^}]+)\}\}/g, (_match, tipo: Tipo, valor: string) => {
    golds.push({ base, documento, tipo, valor });
    return valor;
  });
  const { covered, detected } = coveredPositions(plain);
  for (const gold of golds) resultados.push({ ...gold, situacao: classify(plain, covered, gold) });
  for (const trecho of falsePositives(plain, detected, golds)) falsosPositivos.push({ base, documento, trecho });
}

// Relatório
const pct = (a: number, b: number) => (b === 0 ? '—' : `${((100 * a) / b).toFixed(1)}%`);
const resumo: Record<string, unknown> = {};
for (const base of ['corpus', 'variacoes', 'validacao', 'total']) {
  const daBase = resultados.filter((r) => base === 'total' || r.base === base);
  console.log(`\n=== ${base.toUpperCase()} ===`);
  console.log('tipo       total  detect.  parcial  perdido  recall');
  const porTipo: Record<string, unknown> = {};
  for (const tipo of [...TIPOS, 'TODOS'] as const) {
    const itens = daBase.filter((r) => tipo === 'TODOS' || r.tipo === tipo);
    const n = (s: Situacao) => itens.filter((r) => r.situacao === s).length;
    const linha = { total: itens.length, detectado: n('detectado'), parcial: n('parcial'), perdido: n('perdido'), recall: pct(n('detectado'), itens.length) };
    porTipo[tipo] = linha;
    console.log(
      `${tipo.padEnd(10)} ${String(linha.total).padStart(5)}  ${String(linha.detectado).padStart(7)}  ${String(linha.parcial).padStart(7)}  ${String(linha.perdido).padStart(7)}  ${linha.recall.padStart(6)}`,
    );
  }
  resumo[base] = porTipo;
}

const naoDetectados = resultados.filter((r) => r.situacao !== 'detectado');
console.log('\nNão detectados por inteiro:');
for (const r of naoDetectados) console.log(`  [${r.situacao}] ${r.tipo.padEnd(8)} ${r.valor}  (${r.documento})`);
console.log('\nTrechos trocados que não são dados da RN-10 (falsos positivos):');
for (const f of falsosPositivos) console.log(`  ${f.trecho}  (${f.documento})`);

const saida = process.argv[2] ?? join(DIR, 'resultado.json');
writeFileSync(
  saida,
  JSON.stringify({ geradoEm: new Date().toISOString(), resumo, naoDetectados, falsosPositivos, itens: resultados }, null, 2),
);
console.log(`\nResultado salvo em ${saida}`);
