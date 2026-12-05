# Simplify — Briefing de Implementação

> Documento de contexto para início da implementação. Consolida as decisões tomadas na fase de levantamento de requisitos e arquitetura. Os documentos completos estão em `/docs`.

## O que é o projeto

Sistema web que traduz documentos jurídicos complexos para linguagem simples, com o objetivo de ampliar o acesso à compreensão da lei por pessoas com menor nível de escolaridade. Trabalho de Conclusão de Curso, desenvolvido individualmente.

O usuário submete um documento (texto, PDF, DOCX ou imagem) e recebe uma versão simplificada estruturada em quatro seções: Tradução Cidadã Direta, Resumo Executivo, Ações e Prazos, e Glossário Técnico.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | Angular |
| Backend | NestJS (Node.js) |
| Banco | PostgreSQL |
| ORM | Prisma |
| IA | Google Gemini (atrás da abstração `AIEngineStrategy`) |
| Extração de texto | `pdf-parse` (PDF), `mammoth` (DOCX) |
| OCR | `Tesseract.js` |
| Anonimização | Regex (implementação própria) |
| Autenticação | JWT (`@nestjs/jwt`) + bcrypt |
| Rate limiting | `@nestjs/throttler` com storage em banco |
| Agendamento | `@nestjs/schedule` (expiração de cache) |
| Testes | Jest (escopo restrito) |
| Local | Docker (PostgreSQL, depois backend) |
| Deploy | Vercel (front) + Render/Railway (back + banco) |

## Arquitetura

**Monorepo** com Clean Architecture e DDD no backend.

```
/simplify
  /apps
    /web              → Angular
    /api              → NestJS
  /packages
    /shared           → contratos e tipos compartilhados
  /docs               → requisitos e arquitetura
```

Camadas do backend: `domain` (entidades e regras puras) → `application` (casos de uso) → `infrastructure` (banco, IA, OCR, extração) → `interfaces` (controllers, DTOs).

Serviços externos são consumidos por contratos definidos no domínio: `AIEngineStrategy`, `IOcrService`, `ITranslationCacheRepository`. Nenhum caso de uso conhece o fornecedor concreto.

## Fluxo de simplificação (síncrono)

A **ordem importa** — ela é o que garante que dados pessoais nunca cheguem ao serviço externo.

1. **Barreiras** — rate limit por IP (anônimos) → aceite de termos → validação de formato e tamanho (máx. 5MB; `.pdf`, `.docx`, `.jpeg`, `.jpg`, `.png`)
2. **Extração** — texto direto, `pdf-parse`, `mammoth` ou `Tesseract.js` conforme a entrada
3. **Validação de legibilidade** — rejeita apenas conteúdo vazio ou sem palavras reconhecíveis. **Extensão não é critério**: trechos jurídicos curtos são válidos
4. **Anonimização** — regex para CPF, CNPJ, RG, CEP, telefone e e-mail; substituição por `[DADO_PESSOAL_N]`; mapa mantido em memória
5. **Hash e cache lookup** — hash calculado sobre o texto **já anonimizado**, o que permite que documentos-modelo idênticos com dados pessoais distintos produzam correspondência. Cache hit salta para a etapa 7
6. **Chamada única ao Gemini** — envia o texto anonimizado e recebe `is_juridico` mais as quatro seções. `is_juridico: false` encerra o fluxo sem gravar no cache. Cronometrar a latência; tratar timeout e falha com degradação graciosa
7. **Pós-processamento local** — reinserção dos dados originais nos marcadores → índice de legibilidade → contagem de caracteres
8. **Persistência** — cache global (sem vínculo de usuário) + histórico (somente autenticados)
9. **Resposta** — payload estruturado com aviso de transparência

```
entrada → extração local → anonimização local → IA externa → reinserção local → resposta
```

Extração e OCR rodam localmente justamente para sustentar essa garantia.

## Conversas e perguntas

Documentos são agrupados em **conversas**, que funcionam como pastas. Uma conversa é criada automaticamente quando o usuário envia um documento sem conversa aberta. A **tradução** de cada documento é **independente**: a conversa não fornece contexto ao modelo nesse fluxo. Essa independência é condição para o cache funcionar.

Cada conversa tem um **chat de perguntas de esclarecimento**, que considera **todos os documentos da conversa** e as **últimas 10 perguntas e respostas**. São permitidas três categorias:

- Definição de termos jurídicos ("o que significa contrato de locação?")
- Explicação ou localização de trechos dos documentos ("me explique a cláusula 4")
- Consequências que os próprios documentos preveem ("o que acontece se eu atrasar?" → "o contrato prevê multa de 10%")

Perguntas que peçam análise do caso concreto — abusividade, previsão do desfecho, recomendação de conduta — devem ser **recusadas**, com encaminhamento a assistência jurídica qualificada, incluindo a Defensoria Pública. Essa contenção vive no prompt e é a principal salvaguarda da RN-06 nesse fluxo.

O fluxo de perguntas é separado do de simplificação e não usa cache, o que permite o contexto compartilhado. A cada pergunta, o contexto é restaurado em memória e reanonimizado com um mapa único, para que os marcadores de documentos diferentes não colidam.

*Alterado na fase 8: antes, as perguntas eram por documento, com só aquele documento como contexto, e consequências previstas no documento eram recusadas.*

## Modelo de dados

```
User (1) ──< (N) Conversation (1) ──< (N) Document (1) ──< (0..1) Feedback
                       │
                       └──< (N) ClarificationQuery

TranslationCache   ← independente
AnonymousUsage     ← independente
```

| Entidade | Papel |
|---|---|
| `User` | conta autenticada; `passwordHash` (bcrypt), `termsAcceptedAt` |
| `Conversation` | pasta de documentos e do chat de perguntas, título editável |
| `Document` | registro de um processamento; guarda **cópia própria** da tradução, o mapa de anonimização **criptografado**, e as métricas (`processingTimeMs`, `originalChars`, `simplifiedChars`, `readabilityScore`, `wasCacheHit`) |
| `TranslationCache` | `contentHash` único e indexado, texto anonimizado, payload, `expiresAt` (90 dias) |
| `ClarificationQuery` | troca do chat da conversa: pergunta e resposta anonimizadas, `wasRefused` e mapa criptografado só com os marcadores usados |
| `Feedback` | positivo/negativo, apenas para autenticados |
| `AnonymousUsage` | `ipHash` + `date` + `count` |

A numeração das regras de negócio foi consolidada: as antigas RN-06 e RN-07 tornaram-se a atual RN-06, e as demais foram renumeradas em sequência.

Quatro decisões que não devem ser revertidas sem motivo:

- **A tradução é duplicada no `Document`**, em vez de referenciar o cache. Isso torna o cache descartável — pode expirar ou ser limpo sem quebrar históricos.
- **O mapa de anonimização é criptografado** com chave em variável de ambiente, permitindo que o usuário reveja o documento com os próprios dados.
- **O cache expira em 90 dias**, via rotina agendada. Expiração não quebra nada: gera cache miss e nova entrada.
- **O rate limit persiste em banco**, não em memória — tier gratuito suspende o serviço por inatividade e zeraria os contadores.

## Regras que restringem a implementação

- **RN-02** — a IA não pode alterar, omitir ou suavizar o sentido jurídico. Obrigações, prazos, multas e penalidades permanecem identificáveis
- **RN-05** — histórico é estritamente pessoal; toda consulta filtra pelo usuário do token
- **RN-06** — vedado parecer, consultoria, opinião ou recomendação de conduta. O aviso de transparência complementa a restrição, não a substitui
- **RN-07** — sessões anônimas não persistem nada vinculado à sessão: sem histórico, sem conversa, sem feedback. A gravação no cache global não conta, por ser desvinculada de identidade
- **RN-10** — dados pessoais estruturados (CPF, CNPJ, RG, CEP, telefone, e-mail) nunca trafegam para o serviço externo, em nenhum fluxo. Nomes e endereços estão fora do escopo desta versão
- **RN-14** — documentos são agrupados em conversas; cada um é traduzido de forma independente, mas o chat de perguntas considera a conversa inteira

## Ordem sugerida de implementação

1. Setup: monorepo, Docker com PostgreSQL, NestJS de pé
2. Schema Prisma a partir do modelo de dados acima
3. **Núcleo**: anonimização → hash/cache → Gemini → resposta estruturada
4. Autenticação, conversas e histórico
5. Frontend Angular
6. Perguntas de esclarecimento
7. Métricas, testes e ajustes

O passo 3 concentra o risco: é onde se descobre se o Gemini entrega qualidade de simplificação e respeita o formato estruturado. Vale validar cedo.

## Testes

Escopo deliberadamente restrito, com Jest:

- Padrões regex de PII — viabiliza medir o recall exigido pelo RNF-12
- Cálculo do índice de legibilidade — valida a métrica central do RNF-07
- Regras de domínio — cache por hash e isolamento de histórico

Testes E2E a partir dos cenários Gherkin ficaram registrados como trabalho futuro.

## Fora de escopo

- Aconselhamento jurídico e análise do caso concreto
- Detecção de nomes e endereços por NER
- Processamento assíncrono com fila
- Testes E2E automatizados
