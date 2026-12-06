# Fases do Projeto

> Roteiro de implementação do Simplify: o que já foi feito, o que falta e como retomar o trabalho em outro computador. Atualizado em 05/12/2026, na Fase 9.

## Situação atual

- **Concluídas:** Fases 0 a 9 e o experimento de avaliação dos prompts. A Fase 8 foi feita antes da 7, por ser só backend.
- **No ar:** site em https://simplify-lovat.vercel.app, API em https://simplify-api-d1pv.onrender.com (cada `git push` no `main` publica de novo).
- **Falta:** conferir a cota anônima de outra rede e escrever o TCC.
- **Situação de cada requisito:** `docs/rastreabilidade.md`.
- **Backend:** 322 testes passando (`npm test -w api`).
- **Frontend:** 72 testes passando (`npm test -w web -- --watch=false`).

---

## Fases concluídas

### Fase 0–1: ambiente e monorepo
Monorepo com npm workspaces: `apps/api` (NestJS), `apps/web` (Angular, ainda vazio) e `packages/shared` (tipos compartilhados entre front e back).

### Fase 2: banco de dados
PostgreSQL 16 em Docker (`docker-compose.yml`).

### Fase 3: estrutura do backend
NestJS em camadas (Clean Architecture): `domain` → `application` → `infrastructure` → `interfaces`.

### Fase 4: schema Prisma
Modelos do banco e primeira migration.

### Fase 5: núcleo da simplificação
| Passo | O que foi feito |
|---|---|
| 5.1 | `Anonymizer`: CPF, CNPJ, RG, CEP, telefone e e-mail viram `[DADO_PESSOAL_N]` (RN-10) |
| 5.2 | `ContentHash` + cache de traduções no banco, validade de 90 dias (RF-08) |
| 5.3 | `GeminiEngine`: saída estruturada, modelo reserva, erro de IA indisponível |
| 5.4 | Índice de legibilidade Flesch (RNF-07) e contagem de caracteres |
| 5.5 | Fluxo completo + rota `POST /simplificacoes` (texto) |
| 5.6 | Upload `POST /simplificacoes/arquivo`: PDF (pdf-parse), DOCX (mammoth), imagens e PDFs escaneados (Tesseract.js, OCR por página, até 20 páginas escaneadas) |

### Experimento de avaliação dos prompts
Pasta `experimentos/`. Prompts v1 e v2 comparados em 12 documentos × 3 repetições, com avaliação às cegas. Resultado levou ao **prompt v3**, que é o prompt usado no produto (`gemini.prompt.ts`). Detalhes em `experimentos/protocolo-avaliacao.md` e `experimentos/erros.md`.

### Fase 6: contas, conversas e histórico
| Passo | O que foi feito |
|---|---|
| 6.1–6.2 | Cadastro (bcrypt) e login com JWT; `JwtAuthGuard` |
| 6.3 | Aceite de termos obrigatório no cadastro (RF-12) |
| 6.4 | Conversas: `POST/GET/PATCH /conversas` |
| 6.5 | Documento salvo na conversa ao simplificar logado; conversa criada automaticamente com título vindo do assunto do documento; mapa de dados pessoais criptografado (AES-256-GCM) |
| 6.6 | Histórico: `GET /conversas/:id/documentos` e `GET /documentos/:id` (RF-09) |
| 6.7 | Exclusão de conta `DELETE /conta`, com senha e exclusão em cascata (RF-15) |
| 6.8 | Feedback `PUT /documentos/:id/feedback` (RF-14) |
| 6.9 | Cota anônima de 2 simplificações/dia por IP (guardado como hash) (RF-16) |

Decisões e limitações da Fase 6 estão em `docs/notas-tcc.md`.

### Fase 8: perguntas de esclarecimento (RF-17)
Chat por conversa: a IA considera todos os documentos da conversa e as últimas 10 perguntas e respostas.

| Passo | O que foi feito |
|---|---|
| 8.1 | Migration: `ClarificationQuery` passa de `documentId` para `conversationId` (cascata) e ganha mapa criptografado próprio; repositório com `listRecent` |
| 8.2 | Contrato `AIEngineStrategy.clarify(contexto)` → `{ wasRefused, answer }` (tipo em `packages/shared`) |
| 8.3 | Prompt de contenção (`gemini-clarification.prompt.ts`), mensagem com tags e `GeminiEngine.clarify`, reaproveitando o modelo reserva |
| 8.4 | `ClarificationContextBuilder`: restaura e reanonimiza a conversa inteira com um mapa único |
| 8.5 | `POST/GET /conversas/:id/perguntas`; erros `INVALID_QUESTION` (400) e `EMPTY_CONVERSATION` (422); mapa salvo só com os marcadores usados |
| 8.6 | Teste real com 13 perguntas (`experimentos/esclarecimentos/`); ajuste de linguagem no prompt e verificação |
| 8.7 | Documentação: RF-17, RN-06, RN-14, arquitetura, briefing e notas do TCC |

Decisões, resultados e limitações da Fase 8 estão em `docs/notas-tcc.md`.

### Fase 7: frontend Angular (`apps/web`)
Interface no estilo de assistente de IA: abre direto no chat ("Qual documento vamos traduzir hoje?"), com menu lateral (hambúrguer no celular). Cada conversa é um fio único com traduções e perguntas em ordem de horário. CSS próprio, tema claro ou escuro conforme o sistema.

| Passo | O que foi feito |
|---|---|
| 7.1 | Projeto Angular 22 no monorepo (Node 26), proxy `/api` → `:3000`, casca da tela (menu lateral, chat vazio) |
| 7.2 | Cadastro com aceite de termos, login, sessão no navegador, *interceptor* do token (401 → tela de entrar), página de Termos de Uso (RF-01, RF-12) |
| 7.3 | Envio de texto e arquivo com validação de formato e 5 MB no navegador; aceite de termos no primeiro envio sem conta; aviso de que nada fica salvo sem conta (RF-02 a RF-04, RF-12) |
| 7.4 | Resultado nas 4 seções, glossário fechado, aviso de IA, métricas e 👍👎 (RF-07, RF-10, RF-14) |
| 7.5 | Conversas no menu, reabrir o fio, renomear; o próximo envio entra na conversa aberta (RF-09, RN-14) |
| 7.6 | Perguntas no mesmo fio: na conversa, o texto vira pergunta e um botão troca para "colar novo documento"; recusas visíveis (RF-17, RN-14) |
| 7.7 | Mensagens de erro da API, "tentar de novo" (503 e sem conexão), cota anônima com convite para criar conta, exclusão de conta com senha (RF-15, RF-16) |
| 7.8 | Documentação e teste real de ponta a ponta (25 verificações, com Gemini e banco) |

Contratos de conversa, documento e pergunta passaram para `packages/shared` (`history.ts`), usados pela API e pelo front. Decisões e limitações em `docs/notas-tcc.md`.

---

### Fase 9: ajustes finais, métricas e entrega
| Passo | O que foi feito |
|---|---|
| 9.1 | Limpeza diária do cache vencido (`@nestjs/schedule`, 3h de Brasília) e também na subida da API (RN-04) |
| 9.2 | Medição de recall da anonimização em três bases; regex ampliadas; na validação, 75,0% → 95,0% (RNF-12, `experimentos/pii/`) |
| 9.3 | Medição do tempo de resposta: histórico de 56 medições e 3 novas; meta não atendida (RNF-09, `experimentos/desempenho/`) |
| 9.4 | Preparo para produção: `GET /saude`, CORS e `trust proxy` por variável de ambiente, endereço da API por ambiente no Angular, `render.yaml`, `vercel.json`, guia `docs/deploy.md` |
| 9.5 | Deploy: Neon (banco), Render (API), Vercel (site). Conferido sem gastar Gemini: `/saude`, HTTPS, CORS só para o site, e pelo navegador cadastro, login, sair e excluir conta |
| 9.6 | Tabela de rastreabilidade de todos os RF/RNF (`docs/rastreabilidade.md`) e notas do TCC |

### Ajustes depois do deploy
| O que | Por quê |
|---|---|
| README de apresentação; guia técnico em `docs/desenvolvimento.md` | Página do GitHub mais clara para quem visita |
| Ícone próprio na aba do navegador | Tirar o ícone padrão do Angular |
| Conversa nova aparece no menu assim que o documento é enviado | A API só cria a conversa quando a tradução termina (15 a 60 s); até lá o menu mostra uma "Nova conversa" provisória |
| Lixeira para apagar uma conversa (`DELETE /conversas/:id`), com confirmação | Tirar conversas antigas do menu. Apaga para sempre os documentos e perguntas daquela conversa; as outras continuam guardadas. Só o dono apaga (outra conta recebe 404) |
| Botão vermelho com texto escuro no tema escuro | Contraste do "Apagar" e do "Excluir conta" |

---

## Pendências

- Conferir a cota anônima em produção a partir de outra rede (celular no 4G): duas redes diferentes devem ter cotas separadas. Isso confirma que o `TRUST_PROXY=1` lê o IP real.
- Escrever no TCC as pendências listadas em `docs/notas-tcc.md`.

---

## Como retomar em outro computador

Passo a passo de instalação e configuração em [desenvolvimento.md](desenvolvimento.md).
