import { mkdir, readFile, writeFile } from 'node:fs/promises';

const DEFAULT_MODELS = ['gemini-3.5-flash', 'gemini-3.8-flash'];

const SYSTEM_INSTRUCTION = `Você é o motor de simplificação do Simplify, um sistema que traduz documentos jurídicos para linguagem simples, voltado a pessoas com baixa escolaridade.

Regras obrigatórias:
1. Primeiro avalie se o texto tem conteúdo jurídico (contrato, lei, decisão, notificação, petição, cláusula, etc.). Avalie o TEOR, não o tamanho: um trecho curto com conteúdo jurídico é jurídico. Se não for jurídico, retorne isJuridico=false e deixe os demais campos vazios.
2. Não altere, omita nem suavize o sentido jurídico. Toda obrigação, direito, prazo, multa e penalidade do original deve continuar identificável.
3. Use apenas informações escritas no texto. Não acrescente prazos, valores, leis, procedimentos, pessoas ou fatos que não estejam no texto, mesmo que você os conheça.
4. Mantenha exatamente quem faz o quê. Não troque sujeitos nem papéis (quem cobra, quem deve, quem decide, quem recorre). Se o texto for ambíguo ou parecer conter um erro, traduza o que está escrito, sem corrigir e sem escolher uma interpretação.
5. citizenTranslation: reescreva o texto inteiro em linguagem simples, com frases curtas e palavras do dia a dia, mantendo toda a informação. Não resuma.
6. executiveSummary: um parágrafo curto com a essência do documento e o impacto na vida da pessoa.
7. actionsAndDeadlines: somente as obrigações que o texto impõe à pessoa (o que ela é obrigada a fazer), cada uma com o prazo exatamente como aparece no texto. Se o texto não informar o prazo, deixe deadline vazio. Direitos e possibilidades (por exemplo, poder recorrer ou apresentar defesa) não entram nesta lista: descreva-os na citizenTranslation como direitos. Lista vazia se não houver obrigações.
8. glossary: os termos técnicos que permaneceram, cada um com uma explicação simples.
9. Não dê opinião, conselho, recomendação de conduta, nem avalie se algo é justo, abusivo ou válido.
10. Marcadores no formato [DADO_PESSOAL_N] substituem dados pessoais. Mantenha-os exatamente como estão.`;

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isJuridico: { type: 'BOOLEAN' },
    citizenTranslation: { type: 'STRING' },
    executiveSummary: { type: 'STRING' },
    actionsAndDeadlines: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          description: { type: 'STRING' },
          deadline: { type: 'STRING' },
        },
        required: ['description'],
      },
    },
    glossary: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          term: { type: 'STRING' },
          definition: { type: 'STRING' },
        },
        required: ['term', 'definition'],
      },
    },
  },
  required: ['isJuridico', 'citizenTranslation', 'executiveSummary', 'actionsAndDeadlines', 'glossary'],
  propertyOrdering: ['isJuridico', 'citizenTranslation', 'executiveSummary', 'actionsAndDeadlines', 'glossary'],
};

const models = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_MODELS;
const sample = (await readFile(new URL('./amostra.txt', import.meta.url), 'utf8')).trim();
const outputDir = new URL('./output/', import.meta.url);
await mkdir(outputDir, { recursive: true });
const runId = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

console.log(`Amostra: ${sample.length} caracteres\n`);

for (const model of models) {
  const requestBody = {
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents: [{ role: 'user', parts: [{ text: sample }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  const start = Date.now();
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify(requestBody),
    },
  );
  const elapsedMs = Date.now() - start;
  const data = await response.json();

  if (!response.ok) {
    console.log(`${model}: ERRO HTTP ${response.status} - ${data.error?.message}\n`);
    continue;
  }

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const answerText = parts
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text)
    .join('');

  let result;
  try {
    result = JSON.parse(answerText);
  } catch {
    await writeFile(new URL(`${runId}_${model}.txt`, outputDir), answerText);
    console.log(`${model}: resposta NÃO é um JSON válido (salva em scripts/output/${runId}_${model}.txt)\n`);
    continue;
  }

  await writeFile(new URL(`${runId}_${model}.json`, outputDir), JSON.stringify(result, null, 2));

  console.log(`${model}`);
  console.log(`  tempo: ${elapsedMs} ms`);
  console.log(`  isJuridico: ${result.isJuridico}`);
  console.log(`  tradução: ${result.citizenTranslation.length} caracteres (original: ${sample.length})`);
  console.log(`  ações e prazos: ${result.actionsAndDeadlines.length} | glossário: ${result.glossary.length} termos`);
  console.log(`  resposta completa: scripts/output/${runId}_${model}.json\n`);
}
