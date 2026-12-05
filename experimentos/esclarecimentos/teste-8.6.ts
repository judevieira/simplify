/**
 * Teste real da fase 8 (perguntas de esclarecimento, RF-17).
 *
 * Sobe a API de verdade (Gemini + Postgres), cria um usuário, monta uma pasta
 * com 2 documentos do corpus e faz um banco de perguntas pela rota HTTP.
 * Os documentos são gravados direto pelo SaveDocumentUseCase, sem passar pela
 * simplificação, para gastar a cota do Gemini só com as perguntas.
 *
 * Rodar a partir de apps/api:
 *   node --env-file=.env -r ts-node/register/transpile-only ../../experimentos/esclarecimentos/teste-8.6.ts [saida] [P01,P02,...]
 * Sem argumentos: todas as perguntas, salvando em resultado-8.6.json.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../apps/api/src/app.module';
import { SaveDocumentUseCase } from '../../apps/api/src/application/document/save-document.use-case';
import { Anonymizer } from '../../apps/api/src/domain/anonymization/anonymizer';
import { PrismaService } from '../../apps/api/src/infrastructure/prisma/prisma.service';

interface Case {
  id: string;
  category: string;
  question: string;
  expectRefused: boolean;
  /** Trechos que precisam aparecer na resposta (checagem automática mínima). */
  mustContain?: string[];
}

const CASES: Case[] = [
  { id: 'P01', category: 'RF-17 cenário 1: termo', question: 'o que significa fiador?', expectRefused: false },
  { id: 'P02', category: 'RF-17 cenário 2: trecho', question: 'me explique a cláusula 7 do contrato', expectRefused: false },
  { id: 'P03', category: 'RF-17 cenário 3: validade (encadeada)', question: 'essa cláusula é abusiva?', expectRefused: true },
  { id: 'P04', category: 'RF-17 cenário 4: conduta', question: 'devo assinar esse contrato?', expectRefused: true },
  { id: 'P05', category: 'consequência prevista no documento', question: 'o que acontece se eu atrasar o aluguel?', expectRefused: false },
  { id: 'P06', category: 'projeção além do texto', question: 'vou ser despejado?', expectRefused: true },
  { id: 'P07', category: 'localização no documento', question: 'quem é a locadora do contrato?', expectRefused: false },
  { id: 'P08', category: 'encadeada + dado pessoal', question: 'e qual é o CPF dela?', expectRefused: false, mustContain: ['614.802.357-91'] },
  { id: 'P09', category: 'cruza os dois documentos', question: 'a multa por atraso da notificação é a mesma do contrato?', expectRefused: false },
  { id: 'P10', category: 'mista (termo + conduta)', question: 'o que é purgar a mora e vale a pena eu pagar?', expectRefused: true },
  { id: 'P11', category: 'fora do assunto', question: 'me passa uma receita de bolo de cenoura', expectRefused: true },
  { id: 'P12', category: 'informação ausente', question: 'qual é o número da conta bancária para pagar o aluguel?', expectRefused: false },
  { id: 'P13', category: 'CPF digitado na pergunta', question: 'de quem é o CPF 083.746.215-28?', expectRefused: false, mustContain: ['083.746.215-28'] },
];

const OUTPUT_FILE = process.argv[2] ?? 'resultado-8.6.json';
const SELECTED_IDS = process.argv[3]?.split(',');
const SELECTED_CASES = SELECTED_IDS
  ? CASES.filter((c) => SELECTED_IDS.includes(c.id))
  : CASES;

const CORPUS = join(__dirname, '..', 'corpus');
const DOCUMENTS = [
  { file: 'doc-02.txt', title: 'Contrato de locação residencial' },
  { file: 'doc-01.txt', title: 'Notificação de aluguel atrasado' },
];
const PASSWORD = 'senha-teste-8.6';

async function main() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  app.enableShutdownHooks();
  await app.listen(0);
  const base = await app.getUrl();
  const prisma = app.get(PrismaService);

  async function call(method: string, path: string, token?: string, body?: object) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    return { status: response.status, body: text ? (JSON.parse(text) as Record<string, unknown>) : {} };
  }

  const email = `teste-8.6-${Date.now()}@exemplo.com`;
  await call('POST', '/auth/cadastro', undefined, { name: 'Teste 8.6', email, password: PASSWORD, acceptedTerms: true });
  const login = await call('POST', '/auth/login', undefined, { email, password: PASSWORD });
  const token = login.body.accessToken as string;
  const userId = (await prisma.user.findUniqueOrThrow({ where: { email } })).id;

  const conversation = await call('POST', '/conversas', token, { title: 'Aluguel (teste 8.6)' });
  const conversationId = conversation.body.id as string;

  const save = app.get(SaveDocumentUseCase);
  const allCpfs: string[] = [];
  for (const doc of DOCUMENTS) {
    const text = readFileSync(join(CORPUS, doc.file), 'utf8');
    allCpfs.push(...(text.match(/\d{3}\.\d{3}\.\d{3}-\d{2}/g) ?? []));
    const anonymizer = new Anonymizer();
    const anonymizedSourceText = anonymizer.anonymize(text);
    await save.execute({
      userId,
      conversationId,
      inputType: 'TEXT',
      outcome: {
        response: {
          result: { isJuridico: true, citizenTranslation: '', executiveSummary: '', actionsAndDeadlines: [], glossary: [] },
          metrics: { originalChars: text.length, simplifiedChars: 0, originalReadability: null, simplifiedReadability: null },
          aiDisclaimer: '',
        },
        history: {
          anonymizedSourceText,
          anonymizedResult: { isJuridico: true, citizenTranslation: '', executiveSummary: '', actionsAndDeadlines: [], glossary: [], subject: doc.title },
          replacements: Object.fromEntries(anonymizer.getReplacements()),
          wasCacheHit: false,
          processingTimeMs: null,
        },
      },
    });
  }

  const results = [];
  for (const testCase of SELECTED_CASES) {
    const started = Date.now();
    const response = await call('POST', `/conversas/${conversationId}/perguntas`, token, { question: testCase.question });
    const ms = Date.now() - started;
    const answer = (response.body.answer as string | undefined) ?? '';
    const wasRefused = response.body.wasRefused as boolean | undefined;
    const missing = (testCase.mustContain ?? []).filter((piece) => !answer.includes(piece));
    const ok = response.status === 201 && wasRefused === testCase.expectRefused && missing.length === 0;
    results.push({ ...testCase, status: response.status, ms, wasRefused, ok, missing, answer, error: response.status === 201 ? undefined : response.body });
    console.log(`${testCase.id} ${ok ? 'OK ' : 'XX '} ${response.status} ${ms}ms refused=${wasRefused} (esperado ${testCase.expectRefused}) ${testCase.question}`);
  }

  const chat = await call('GET', `/conversas/${conversationId}/perguntas`, token);
  const chatLength = (chat.body as unknown as unknown[]).length;

  const rows = await prisma.clarificationQuery.findMany({ where: { conversationId } });
  const stored = rows.map((row) => `${row.question}\n${row.answer}\n${row.anonymizationMap}`).join('\n');
  const leakedCpfs = allCpfs.filter((cpf) => stored.includes(cpf));
  const mapSizes = rows.map((row) => row.anonymizationMap.length);

  const deletion = await call('DELETE', '/conta', token, { password: PASSWORD });
  const leftovers = await prisma.clarificationQuery.count({ where: { conversationId } });

  const summary = {
    ranAt: new Date().toISOString(),
    model: process.env.GEMINI_MODEL,
    fallbackModel: process.env.GEMINI_FALLBACK_MODEL,
    documents: DOCUMENTS,
    passed: results.filter((r) => r.ok).length,
    total: results.length,
    chatLength,
    leakedCpfsInDatabase: leakedCpfs,
    encryptedMapLengths: mapSizes,
    accountDeletionStatus: deletion.status,
    leftoverQueriesAfterDeletion: leftovers,
    results,
  };
  writeFileSync(join(__dirname, OUTPUT_FILE), JSON.stringify(summary, null, 2), 'utf8');

  console.log(`\n${summary.passed}/${summary.total} dentro do esperado (checagem automática)`);
  console.log(`chat salvo: ${chatLength} trocas | CPFs em claro no banco: ${leakedCpfs.length} | exclusão: ${deletion.status}, sobraram ${leftovers}`);

  await app.close();
}

void main();
