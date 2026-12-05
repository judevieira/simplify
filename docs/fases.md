# Fases do Projeto

> Roteiro de implementação do Simplify: o que já foi feito, o que falta e como retomar o trabalho em outro computador. Atualizado em 04/12/2026, ao fim da Fase 8.

## Situação atual

- **Concluídas:** Fases 0 a 6, Fase 8 e o experimento de avaliação dos prompts. A Fase 8 foi feita antes da 7, por ser só backend.
- **Próxima:** Fase 7 (frontend Angular).
- **Backend:** 296 testes passando (`npm test -w api`).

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

---

## Fases pendentes

### Fase 7: frontend Angular (`apps/web`)
- Telas de cadastro, login e "continuar sem cadastro" (RF-01), com aceite de termos também para anônimos (RF-12).
- Caixa de texto e upload com validação de formato e tamanho no navegador (RF-02, RF-03, RF-04).
- Exibição das 4 seções: Tradução Cidadã Direta em destaque, Resumo, Ações e Prazos, Glossário fechado por padrão (RF-07). Respeitar quebras de linha (`white-space: pre-line`).
- Aviso fixo de IA (RF-10) e métricas (legibilidade, caracteres).
- Lista de conversas e histórico (RF-09); guardar a conversa aberta e enviá-la nos próximos uploads.
- Botões de feedback (RF-14), exclusão de conta (RF-15), mensagem de cota atingida (RF-16).
- Mensagens de erro da API (422, 415, 413, 429, 503).
- Chat de perguntas dentro da conversa (`POST/GET /conversas/:id/perguntas`), com o aviso de IA em cada resposta e as recusas visíveis. A tela deve deixar claro que a tradução considera um documento só e o chat considera a conversa inteira (RN-14).

### Fase 9: ajustes finais, métricas e entrega
- Rotina agendada para apagar cache vencido (90 dias), prevista com `@nestjs/schedule` e ainda não feita.
- Medir o tempo de resposta com mais repetições (RNF-09: um contrato de 2,9 mil caracteres levou 16 s, meta de 15 s).
- Deploy: Vercel (front) + Render/Railway (back e banco); configurar `trust proxy` para a cota por IP.
- Escrever no TCC as pendências listadas em `docs/notas-tcc.md`.

---

## Como retomar em outro computador

Passo a passo de instalação e configuração no [README](../README.md).
