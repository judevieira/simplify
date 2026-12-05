# Arquitetura — Simplify

> Documento de arquitetura do sistema. Registra o estilo arquitetural adotado, o fluxo de processamento e as decisões estruturais do projeto.

## 1. Estilo arquitetural

O backend adota **Clean Architecture** combinada com conceitos de **Domain-Driven Design (DDD)**, organizando o código em camadas com dependências apontando sempre para o domínio.

| Camada | Responsabilidade |
|---|---|
| `domain` | Entidades, value objects e regras de negócio puras, sem dependência de framework |
| `application` | Casos de uso que orquestram o domínio |
| `infrastructure` | Implementações concretas: banco de dados, API de IA, OCR, extração de texto |
| `interfaces` | Controllers, DTOs de entrada/saída e adaptadores HTTP |

### Organização do repositório

Adotado **monorepo**, justificado pelo desenvolvimento individual: elimina a fricção de versionar contratos entre repositórios separados e permite refatorações que atravessam frontend e backend em um único commit.

```
/simplify
  /apps
    /web              → frontend Angular
    /api              → backend NestJS
  /packages
    /shared           → contratos e tipos compartilhados
  /docs               → requisitos, diagramas e decisões de arquitetura
```

### Inversão de dependência

Serviços externos são consumidos através de contratos definidos no domínio, nunca diretamente. Isso mantém as regras de negócio independentes de fornecedor e permite substituição sem impacto no núcleo da aplicação (RNF-06).

| Contrato | Implementação atual | Motivação |
|---|---|---|
| `AIEngineStrategy` | Google Gemini | Permite trocar de provedor de LLM sem alterar casos de uso |
| `IOcrService` | Tesseract.js | Permite migrar para OCR em nuvem caso a qualidade local se mostre insuficiente |
| `ITranslationCacheRepository` | PostgreSQL | Permite migração futura para Redis sem impacto no domínio |

## 2. Fluxo de processamento de uma simplificação

O processamento é **síncrono**: o usuário aguarda a resposta na mesma requisição. A escolha privilegia simplicidade de implementação, adequada ao volume e ao escopo do projeto. Processamento assíncrono com fila fica registrado como trabalho futuro.

### Ordem das etapas

**1. Barreiras de entrada** — executadas antes de qualquer processamento custoso:

- Rate limiting por IP para usuários anônimos (RNF-11) — requisição excedente é bloqueada na camada central, sem atingir os controllers
- Verificação de aceite dos Termos de Uso (RF-12)
- Validação de formato e tamanho do arquivo (RF-04)

**2. Extração de texto** (RF-06):

| Entrada | Mecanismo |
|---|---|
| Texto digitado/colado | Uso direto |
| PDF | `pdf-parse` |
| DOCX | `mammoth` |
| Imagem (JPEG/JPG/PNG) | `Tesseract.js` (OCR) |

Falha na extração encerra o fluxo com mensagem orientativa ao usuário.

**3. Validação de legibilidade da entrada** (RF-05) — heurística local que rejeita apenas conteúdo vazio ou sequências sem palavras reconhecíveis. A extensão do texto **não** é critério de rejeição: trechos curtos com teor jurídico legítimo — uma cláusula isolada, a menção a um prazo processual — seguem normalmente. A avaliação sobre a natureza jurídica do conteúdo cabe exclusivamente à etapa 6, que analisa teor e não comprimento.

**4. Anonimização de dados sensíveis** (RF-13, RN-10) — detecção por expressões regulares de CPF, CNPJ, RG, CEP, telefone e e-mail. Os valores são substituídos por marcadores neutros (`[DADO_PESSOAL_N]`). O mapa de correspondência nunca sai do servidor: para usuários anônimos, existe **apenas em memória** durante a requisição; para usuários autenticados, é também gravado no histórico **criptografado** (AES-256-GCM), conforme a seção 5.

**5. Cálculo do hash e consulta ao cache** (RF-08, RN-04):

O hash é calculado sobre o **texto já anonimizado**, e não sobre o original. Esta é uma decisão deliberada com dois efeitos:

- **Aumenta drasticamente a taxa de reaproveitamento.** Documentos-modelo idênticos que diferem apenas nos dados pessoais (por exemplo, o mesmo contrato de aluguel com CPFs distintos) tornam-se textualmente iguais após a anonimização, resultando em correspondência no cache. Caso o hash fosse calculado sobre o texto original, praticamente nenhum documento real produziria reaproveitamento.
- **Reforça a privacidade do cache.** O conteúdo armazenado contém apenas marcadores, jamais dados pessoais reais. Cada usuário reinsere seus próprios valores localmente ao final do fluxo, o que mantém o cache genuinamente desvinculado de identidade (RN-04).

Em caso de correspondência (*cache hit*), o fluxo salta diretamente para a etapa 7.

**6. Chamada ao motor de IA** — uma **única requisição** ao Gemini, contendo o texto anonimizado e a instrução de retorno estruturado.

A resposta inclui o campo `is_juridico`, que atende à validação de escopo do RF-11:

- `is_juridico: false` → o fluxo é encerrado com mensagem ao usuário e o resultado **não é gravado no cache**
- `is_juridico: true` → a resposta traz as quatro seções previstas na RN-03: Tradução Cidadã Direta, Resumo Executivo, Ações e Prazos e Glossário Técnico

A validação de natureza jurídica ocorre necessariamente **após** a anonimização, garantindo que nenhum dado sensível seja transmitido ao serviço externo em qualquer etapa. Consolidar validação e tradução em uma única chamada reduz custo e latência frente à alternativa de duas requisições distintas.

O prompt deve instruir explicitamente o modelo a avaliar o **teor** do conteúdo, e não sua extensão: trechos curtos com conteúdo jurídico legítimo devem ser classificados como `is_juridico: true`.

Nesta etapa são aplicados:
- Medição do tempo de resposta em milissegundos (RNF-03), com meta definida no RNF-09
- Tratamento gracioso de falhas, timeouts e esgotamento de cota (RNF-05)

**7. Pós-processamento** — executado localmente:

- Reinserção dos dados originais nos marcadores, a partir do mapa da requisição (ao consultar o histórico, a partir do mapa decifrado)
- Cálculo do índice de legibilidade do texto simplificado (RNF-07)
- Contagem de caracteres do texto original e do texto gerado (RNF-04)

**8. Persistência**:

| Destino | Condição |
|---|---|
| Cache global (hash → tradução anonimizada) | Sempre, exceto quando `is_juridico: false` |
| Histórico do usuário (resultado e texto de entrada anonimizados + mapa criptografado) | Somente para usuários autenticados |

Sessões anônimas não produzem nenhum registro de histórico, em conformidade com a RN-07.

Para usuários autenticados, a conversa de destino é verificada **antes** da chamada à IA e da extração de texto: uma conversa inexistente ou de outra pessoa é recusada sem consumir cota do serviço externo.

**9. Resposta** — payload estruturado com as quatro seções, acompanhado do aviso obrigatório de transparência sobre o uso de IA e suas limitações (RF-10).

### Pipeline de privacidade

A ordem das etapas é desenhada para que dados pessoais nunca deixem o servidor:

```
entrada → extração local → anonimização local → IA externa → reinserção local → resposta
```

Extração de texto e OCR executam localmente justamente para preservar essa garantia: em nenhum momento o documento bruto é transmitido a terceiros.

## 3. Organização em conversas

Documentos são agrupados em **conversas**, equivalentes a pastas, que também abrigam o chat de perguntas de esclarecimento (seção 4). O comportamento segue o de assistentes de IA conversacionais (RN-14):

- ao enviar um documento **sem** uma conversa aberta, o sistema cria automaticamente uma conversa nova, intitulada com o **assunto do documento** identificado pela IA na mesma chamada da simplificação (com título padrão "Documento de dd/mm/aaaa" quando o assunto não vem ou contém marcador de dado pessoal);
- ao enviar **com** uma conversa aberta, o documento é adicionado a ela.

O sistema não tenta inferir relação entre documentos: quem decide em qual conversa um documento entra é o usuário, ao abrir ou não uma conversa existente.

A **tradução** de cada documento é feita de forma **independente**, sem considerar os demais documentos da mesma conversa. Essa independência é condição para o funcionamento do cache: a mesma entrada deve produzir sempre a mesma saída, qualquer que seja o contexto em que foi submetida.

O **chat de perguntas** (seção 4), ao contrário, considera a conversa inteira. Como esse fluxo não usa cache, o contexto compartilhado não afeta a regra acima. A interface deve deixar clara a diferença: a tradução de um documento não considera os outros; o chat considera.

> *Nota de versionamento (fase 8): esta seção dizia que a conversa era um recurso "puramente organizacional" e que a interface devia evitar termos que sugerissem "processamento conjunto inexistente". Com o chat da fase 8, o processamento conjunto passou a existir, mas só nas perguntas.*

## 4. Fluxo de perguntas de esclarecimento

Perguntas de esclarecimento (RF-17) formam um chat que pertence à **conversa**, num fluxo separado da simplificação e sem cache. Rotas: `POST /conversas/:id/perguntas` (perguntar) e `GET /conversas/:id/perguntas` (histórico do chat), ambas exigindo login.

1. **Validação:** a pergunta precisa ter de 1 a 500 caracteres (400 `INVALID_QUESTION`); a conversa precisa ser do usuário (404 `CONVERSATION_NOT_FOUND`). Essas verificações vêm antes de qualquer chamada à IA.
2. **Montagem do contexto** (`ClarificationContextBuilder`): busca todos os documentos da conversa e as últimas 10 perguntas e respostas. Cada item está salvo com marcadores próprios e mapa próprio, então o builder descriptografa cada mapa, restaura o texto **em memória** e passa tudo (documentos, depois histórico, depois a pergunta nova) por **um único `Anonymizer`**. O resultado é um mapa único e consistente: o mesmo dado recebe sempre o mesmo marcador, e dados diferentes nunca dividem um marcador.
3. **Conversa vazia:** sem documentos, a pergunta é recusada (422 `EMPTY_CONVERSATION`) sem chamar a IA.
4. **Chamada à IA** (`AIEngineStrategy.clarify`): prompt de contenção próprio (`gemini-clarification.prompt.ts`) e saída estruturada `{ wasRefused, answer }`, com a decisão de recusa gerada primeiro. O contexto vai delimitado por tags (`<documentos>`, `<conversa_anterior>`, `<pergunta>`), e o prompt declara o conteúdo dos documentos como material de consulta, não como instrução. Falhas usam o mesmo modelo reserva da simplificação.
5. **Classificação de escopo**, feita pela própria IA no campo `wasRefused`:
   - termo, trecho ou consequência prevista no documento → resposta didática;
   - análise do caso, validade, previsão além do texto, recomendação de conduta ou assunto alheio → recusa com encaminhamento a assistência jurídica qualificada;
   - pergunta mista → responde a parte permitida e marca recusa;
   - informação ausente nos documentos → "o documento não informa", sem recusa.
6. **Gravação:** pergunta e resposta são salvas **anonimizadas**, com um mapa criptografado que contém **só os marcadores que aparecem nelas** (minimização).
7. **Resposta** ao usuário com os dados originais reinseridos e o aviso de transparência.

A contenção de escopo é implementada no prompt e foi exercitada num teste real (`experimentos/esclarecimentos/`), por ser a principal salvaguarda da RN-06 nesse fluxo.

> *Nota de versionamento (fase 8): o fluxo previa uma pergunta por documento, com só aquele documento como contexto. Passou a ser um chat por conversa, com todos os documentos e o histórico recente, o que exigiu a reanonimização única do passo 2.*

## 5. Modelo de dados

### Entidades

**`User`** — usuários autenticados.

| Campo | Tipo | Observação |
|---|---|---|
| `id` | UUID | |
| `name` | String | |
| `email` | String | único |
| `passwordHash` | String | bcrypt (RNF-01) |
| `termsAcceptedAt` | DateTime? | registro do aceite (RF-12) |
| `createdAt` | DateTime | |

**`Conversation`** — agrupamento de documentos e do chat de perguntas sobre eles, criado automaticamente no envio de um documento sem conversa aberta, ou manualmente pelo usuário (RN-14).

| Campo | Tipo | Observação |
|---|---|---|
| `id` | UUID | |
| `userId` | UUID | FK → User (exclusão em cascata) |
| `title` | String | assunto do primeiro documento, gerado pela IA; editável pelo usuário |
| `createdAt` / `updatedAt` | DateTime | |

**`Document`** — registro de um processamento, exibido no histórico (RF-09).

| Campo | Tipo | Observação |
|---|---|---|
| `id` | UUID | |
| `conversationId` | UUID | FK → Conversation (exclusão em cascata) |
| `title` | String | assunto do documento, gerado pela IA |
| `inputType` | Enum | `TEXT` / `PDF` / `DOCX` / `IMAGE` |
| `translationPayload` | Json | cópia própria da tradução (as quatro seções da RN-03), **anonimizada** |
| `anonymizationMap` | Text | mapa marcador → valor original, **criptografado** (AES-256-GCM, formato `iv:tag:conteúdo`) |
| `anonymizedSourceText` | Text | texto de entrada (digitado ou extraído do arquivo) com marcadores — base para consulta no histórico e contexto das perguntas de esclarecimento |
| `wasCacheHit` | Boolean | métrica de eficiência do cache |
| `processingTimeMs` | Int? | RNF-03 — nulo em caso de cache hit |
| `originalChars` / `simplifiedChars` | Int | RNF-04 |
| `readabilityScore` | Float? | RNF-07 |
| `createdAt` | DateTime | |

**`TranslationCache`** — cache global, sem qualquer vínculo com usuário (RN-04).

| Campo | Tipo | Observação |
|---|---|---|
| `id` | UUID | |
| `contentHash` | String | único e indexado — hash do texto **anonimizado** |
| `anonymizedSourceText` | Text | texto de entrada com marcadores |
| `translationPayload` | Json | as quatro seções da RN-03 |
| `createdAt` | DateTime | |
| `expiresAt` | DateTime | `createdAt` + 90 dias |

**`ClarificationQuery`** — uma troca (pergunta e resposta) do chat da conversa (RF-17).

| Campo | Tipo | Observação |
|---|---|---|
| `id` | UUID | |
| `conversationId` | UUID | FK → Conversation (exclusão em cascata); índice com `createdAt` |
| `question` / `answer` | Text | **anonimizados** |
| `wasRefused` | Boolean | indica recusa (total ou parcial) por pergunta fora de escopo |
| `anonymizationMap` | Text | mapa **criptografado** só com os marcadores presentes na pergunta ou na resposta |
| `createdAt` | DateTime | |

*Alterado na fase 8: antes ligada a `Document` (`documentId`), sem mapa próprio. Migration `20261204024854_clarification_per_conversation`.*

**`Feedback`** — avaliação de qualidade (RF-14), disponível apenas para usuários autenticados.

| Campo | Tipo | Observação |
|---|---|---|
| `id` | UUID | |
| `documentId` | UUID | FK → Document |
| `isPositive` | Boolean | |
| `createdAt` | DateTime | |

**`AnonymousUsage`** — controle de cota diária por IP (RF-16, RN-08).

| Campo | Tipo | Observação |
|---|---|---|
| `ipHash` | String | IP armazenado sob hash — endereço IP é dado pessoal pela LGPD |
| `date` | Date | chave composta com `ipHash` |
| `count` | Int | |

### Relacionamentos

```
User (1) ──< (N) Conversation (1) ──< (N) Document (1) ──< (0..1) Feedback
                       │
                       └──< (N) ClarificationQuery

TranslationCache   ← independente, sem relação com Document
AnonymousUsage     ← independente, controle de cota
```

Todas as ligações a partir de `User` usam **exclusão em cascata** no banco: apagar o usuário remove, numa única operação atômica, suas conversas, documentos, feedbacks e perguntas de esclarecimento (RN-09). `TranslationCache` e `AnonymousUsage` não são afetados, por não terem vínculo com o usuário.

### Decisões de modelagem

**Duplicação da tradução no `Document`.** O histórico mantém cópia própria do resultado, em vez de referenciar o cache. Isso torna `TranslationCache` genuinamente descartável: entradas podem expirar ou ser removidas sem quebrar nenhum histórico. O custo adicional em armazenamento é irrelevante para conteúdo textual e a independência elimina uma dependência crítica disfarçada de otimização. Também reforça a RN-09: excluir a conta apaga efetivamente os documentos do usuário, sem depender do estado do cache.

**Mapa de anonimização criptografado.** O `Document` armazena o mapa de correspondência entre marcadores e valores originais em formato criptografado, permitindo que o usuário reveja seu documento com os próprios dados ao consultar o histórico. A chave de criptografia reside em variável de ambiente, fora do banco. Consequência assumida: o `Document` passa a conter dado pessoal — o que é coerente com sua natureza de registro pessoal e reforça a importância da exclusão definitiva prevista na RN-09. Risco operacional: a perda da chave torna os mapas ilegíveis, e o histórico deixa de poder ser exibido com os dados originais.

**Texto de entrada anonimizado, sem o arquivo original.** O histórico guarda o texto do documento (digitado ou extraído do PDF, DOCX ou imagem) com marcadores no lugar dos dados pessoais, e não o arquivo enviado. O texto basta para consulta e para servir de contexto às perguntas de esclarecimento, que assim também chegam à IA sem dados pessoais; guardar arquivos aumentaria o armazenamento e a superfície de exposição.

**Encerramento de sessão após exclusão de conta.** Os tokens JWT não guardam estado no servidor e continuam válidos até expirar. Para que a exclusão encerre o acesso imediatamente (RF-15), o guard de autenticação confirma a existência do usuário a cada requisição, por consulta pela chave primária. A exclusão exige a senha atual, para que um token obtido indevidamente não baste para apagar a conta.

**Expiração do cache (TTL de 90 dias).** Cada entrada do cache carrega prazo de validade, com rotina agendada removendo registros vencidos. A expiração não afeta o funcionamento: conteúdo expirado simplesmente não produz correspondência, resultando em nova chamada à IA e nova entrada com prazo renovado. A janela de 90 dias equilibra o reaproveitamento de documentos-modelo, que reaparecem em ciclos mensais e trimestrais, com o princípio da necessidade previsto na LGPD — evitando retenção indefinida de conteúdo de terceiros.

**Persistência do rate limiting em banco.** Os contadores de cota anônima residem em tabela, e não em memória. Ambientes de hospedagem em tier gratuito suspendem o serviço por inatividade, o que zeraria contadores em memória e tornaria a cota contornável por simples espera. A verificação é feita por um único guard (`AnonymousQuotaGuard`), aplicado às rotas de simplificação logo após a identificação opcional do usuário, o que atende à aplicação centralizada exigida pelo RNF-11. Optou-se por um guard próprio em vez do `@nestjs/throttler` com armazenamento customizado: a regra é uma cota **diária** simples, e o guard próprio resolve com uma única instrução SQL atômica (`INSERT ... ON CONFLICT ... RETURNING`), sem que requisições simultâneas escapem do limite. O IP é guardado como HMAC-SHA256 com segredo em variável de ambiente (RN-08): um hash simples seria reversível, dado que o espaço de endereços IPv4 é pequeno. O "dia" da cota segue o fuso de São Paulo. O limite é de **2 simplificações por dia** sem conta; tentativas bloqueadas também são contadas.

**Feedback restrito a usuários autenticados.** `Feedback` referencia `Document`, que só existe para contas autenticadas. Sessões anônimas não produzem histórico (RN-07) e, por consequência, não avaliam traduções.

**Registro de recusas.** O campo `wasRefused` em `ClarificationQuery` permite quantificar com que frequência usuários solicitam aconselhamento jurídico e são corretamente redirecionados, produzindo evidência empírica da eficácia da salvaguarda prevista na RN-06.

**Perguntas ligadas à conversa, não ao documento.** O chat considera todos os documentos da conversa, então cada troca pertence à conversa. Apagar a conversa ou a conta apaga o chat em cascata.

**Contexto remontado a cada pergunta.** Cada documento e cada troca guardam o próprio mapa de anonimização, com numeração que começa em `[DADO_PESSOAL_1]`. Juntá-los diretamente faria dados diferentes dividirem o mesmo marcador. Em vez de renumerar o que está salvo, o contexto é restaurado em memória e reanonimizado de uma vez a cada pergunta. O custo (descriptografar e aplicar as expressões regulares) é de milissegundos, e os dados reais nunca saem do servidor.

**Mapa mínimo por troca.** O `Anonymizer` da pergunta conhece todos os dados pessoais da conversa, mas cada troca guarda só os marcadores que de fato aparecem nela (princípio da necessidade, LGPD). Uma pergunta que não cita ninguém fica com o mapa vazio.

**Histórico limitado a 10 trocas.** Só as 10 trocas mais recentes vão para a IA (`ClarificationHistory.CONTEXT_LIMIT`). Isso basta para resolver referências como "ele" ou "isso", e o peso do contexto fica com os documentos, que são a fonte das respostas. O chat inteiro continua salvo e visível na tela.

## 6. Escopo declarado

As seguintes capacidades foram avaliadas e deliberadamente mantidas fora do escopo desta versão:

| Item | Justificativa |
|---|---|
| Aconselhamento jurídico e análise do caso concreto | Vedado pela RN-06. Perguntas de esclarecimento são permitidas e delimitadas pelo RF-17, restritas a definição de termos, explicação de trechos dos documentos da conversa e consequências que esses documentos preveem; solicitações de avaliação de validade, previsão além do texto ou recomendação de conduta são recusadas com encaminhamento a assistência jurídica qualificada |
| IA que decide sozinha quando consultar o histórico (*function calling*) | Considerada para o chat: a IA pediria o histórico só quando precisasse. Exigiria duas chamadas por pergunta (mais lenta e com o dobro de consumo da cota) para economizar poucos caracteres, já que o histórico pesa pouco perto dos documentos. Registrada como trabalho futuro |
| Detecção de nomes e endereços por NER | Exigiria microserviço em Python com modelo de linguagem, complexidade desproporcional ao projeto. A anonimização cobre dados estruturados, que são os de formato determinístico e maior criticidade |
| Testes E2E automatizados a partir dos cenários Gherkin | Descartado pelo esforço de implementação dos steps. Mantidos testes unitários nos pontos de maior valor |
| Processamento assíncrono com fila | O modelo síncrono atende ao volume esperado com implementação significativamente mais simples |
