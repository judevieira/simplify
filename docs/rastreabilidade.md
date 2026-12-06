# Rastreabilidade: requisitos × implementação

Situação de cada requisito ao fim da Fase 9 (05/12/2026), com a evidência que sustenta o status. Testes automáticos: 322 na API (`npm test -w api`) e 72 no front (`npm test -w web -- --watch=false`).

Em produção: https://simplify-lovat.vercel.app (site) e https://simplify-api-d1pv.onrender.com (API).

Legenda: ✅ atendido · ⚠️ atendido em parte · ❌ não atendido · 🕓 falta conferir em produção

## Requisitos funcionais

| RF | Requisito | Prior. | Status | Evidência |
|---|---|---|---|---|
| RF-01 | Autenticação e acesso anônimo | Must | ✅ | Cadastro (bcrypt) e login JWT; app abre no chat sem conta. Teste real da Fase 7 (cadastro, login, sair, e-mail repetido) |
| RF-02 | Entrada de texto | Must | ✅ | Caixa de envio do chat; `POST /simplificacoes` |
| RF-03 | Arquivos e imagens | Must | ✅ | `POST /simplificacoes/arquivo`: PDF, DOCX, JPG, PNG; PDF traduzido no teste real da Fase 7 |
| RF-04 | Bloqueio de arquivos inválidos | Must | ✅ | Formato e 5 MB checados no navegador e na API (415, 413); teste real (planilha barrada) |
| RF-05 | Entrada vazia ou ilegível | Should | ✅ | `InputReadability` → 422 `UNREADABLE_INPUT`, sem chamar a IA |
| RF-06 | Extração de texto | Must | ✅ | pdf-parse, mammoth, Tesseract (OCR por página, até 20 páginas escaneadas) |
| RF-07 | Resposta estruturada | Must | ✅ | 4 seções, Tradução Cidadã em destaque, glossário fechado (`simplification-card`) |
| RF-08 | Cache por hash | Should | ✅ | Hash do texto anonimizado, 90 dias, limpeza diária; respostas do modelo reserva não entram (Fase 7). Mesmo texto: 0,3 s |
| RF-09 | Histórico | Must | ✅ | Conversas no menu, fio reaberto em ordem (teste real da Fase 7); lixeira para apagar uma conversa, com confirmação |
| RF-10 | Aviso de IA | Must | ✅ | Em toda tradução e resposta, e no rodapé da tela |
| RF-11 | Conteúdo não jurídico | Must | ✅ | `isJuridico: false` → 422 `NOT_LEGAL`, sem cache (o doc-12, bilhete escolar, foi recusado na medição da Fase 9) |
| RF-12 | Aceite de termos | Must | ✅ | No cadastro (gravado no servidor) e no 1º envio sem conta (gravado só no navegador, por causa da RN-07) |
| RF-13 | Anonimização antes da IA | Must | ✅ | `Anonymizer`; recall medido no RNF-12 |
| RF-14 | Feedback | Could | ✅ | 👍👎 para quem tem conta (`PUT /documentos/:id/feedback`) |
| RF-15 | Exclusão de conta | Must | ✅ | `DELETE /conta` com senha, cascata no banco; teste real (banco sem resto) |
| RF-16 | Cota anônima | Should | ✅ 🕓 | 2 por dia por IP (HMAC). Em produção, `TRUST_PROXY=1` para ler o IP real; falta conferir de duas redes diferentes |
| RF-17 | Perguntas de esclarecimento | Should | ✅ | Chat por conversa (escopo alterado na Fase 8); 13/13 no teste real |

## Requisitos não funcionais

| RNF | Requisito | Prior. | Status | Evidência |
|---|---|---|---|---|
| RNF-01 | Senha com hash | Must | ✅ | bcrypt com salt; senha nunca em log |
| RNF-02 | Isolamento entre contas | Must | ✅ | Toda consulta filtra pelo usuário do token; registro de outra conta → 404 |
| RNF-03 | Registro da latência da IA | Should | ✅ | `processingTimeMs` gravado em cada documento |
| RNF-04 | Contagem de caracteres | Should | ✅ | `originalChars` e `simplifiedChars` gravados e mostrados na tela |
| RNF-05 | Falha da IA | Must | ✅ | Modelo reserva, 503 com mensagem clara, botão "Tentar de novo" |
| RNF-06 | IA trocável | Should | ✅ | Casos de uso dependem só de `AIEngineStrategy` |
| RNF-07 | Legibilidade | Should | ⚠️ | Índice Flesch calculado e gravado (critério do cenário ✅). Nível de ensino fundamental não comprovado: Flesch médio da tradução com o prompt v3 ≈ 49, contra 31 a 39 nos originais |
| RNF-08 | HTTPS | Must | ✅ | Em produção: site na Vercel (HTTPS), API no Render (HTTP redireciona para HTTPS, 301), banco no Neon (`sslmode=require`), Gemini (HTTPS) |
| RNF-09 | 15 s em 95% | Should | ❌ | Histórico: 27% em até 15 s, p95 de 72 s; medição nova: 14,4 e 14,9 s (`experimentos/desempenho/`) |
| RNF-10 | Exclusão definitiva | Must | ✅ | Exclusão imediata e em cascata, numa operação; acesso termina na hora |
| RNF-11 | Cota centralizada | Should | ✅ | Um único guard nas rotas de processamento; as perguntas exigem login |
| RNF-12 | Recall ≥ 90% na detecção | Must | ✅ | 95,0% na base de validação (75,0% antes do ajuste); `experimentos/pii/` |
