# Requisitos Não Funcionais

> **Legenda de Prioridade (MoSCoW):** `Must` (obrigatório para o MVP) · `Should` (importante, mas não bloqueia o lançamento) · `Could` (desejável, pode ficar para uma iteração futura)
>
> Cada requisito referencia a(s) Regra(s) de Negócio (RN) que sustenta, quando aplicável. Requisitos de qualidade de origem estritamente arquitetural são marcados como tal. Tecnologias concretas são registradas no documento de Stack Tecnológica.

## RNF-01: Proteção Criptográfica de Credenciais

**Rastreabilidade:** apoia RN-05 · **Prioridade:** Must

**Descrição:** O sistema deve garantir a confidencialidade das credenciais de acesso, aplicando algoritmo de hashing seguro com salt na camada de negócio do backend antes de persistir qualquer dado de senha. A senha em texto claro não deve ser armazenada nem registrada em log em nenhuma circunstância.

```gherkin
# language: pt
Funcionalidade: Proteção Criptográfica de Senhas
  Como um usuário do Simplify
  Quero que minha senha seja armazenada de forma irreversível
  Para que minha credencial não seja exposta caso a base de dados seja comprometida

  Cenário: Criptografia de senha no ato de registro
    Dado que um visitante está submetendo o formulário de cadastro com uma senha válida
    Quando a camada de serviço interceptar a requisição de criação de usuário
    Então o sistema deve processar a senha utilizando algoritmo de hashing forte com salt adequado
    E persistir apenas a cadeia de caracteres gerada e irreversível
```

## RNF-02: Isolamento de Registros e Autorização de Escopo

**Rastreabilidade:** RN-05 · **Prioridade:** Must

**Descrição:** O backend deve impor mecanismo de validação de sessão que garanta o isolamento completo de dados, impedindo que um usuário autenticado acesse o histórico, as conversas ou os documentos de outras contas.

```gherkin
# language: pt
Funcionalidade: Isolamento de Registros e Autorização
  Como um usuário do Simplify
  Quero que meus documentos sejam inacessíveis a outras contas
  Para que meu histórico permaneça privado

  Cenário: Bloqueio de acesso a histórico de terceiros
    Dado que um usuário autenticado possui um identificador próprio
    Quando ele tentar acessar o histórico associado a outra conta
    Então a camada de autorização deve barrar a execução da requisição
    E retornar erro de recurso não encontrado (404) sem expor qualquer dado do outro usuário
```

> *Nota de implementação: o registro de outra conta é tratado como inexistente (404), e não como acesso negado (403). Responder 403 confirmaria que o identificador existe, o que já é uma informação sobre a outra conta.*

## RNF-03: Auditoria Automatizada de Latência da IA

**Rastreabilidade:** origem arquitetural; sustenta a avaliação do RNF-09 · **Prioridade:** Should

**Descrição:** O sistema deve medir e registrar, em milissegundos, o tempo decorrido entre o envio da requisição ao motor externo de Inteligência Artificial e o recebimento da resposta, persistindo essa métrica junto ao registro do processamento para posterior análise estatística.

```gherkin
# language: pt
Funcionalidade: Auditoria de Latência da IA
  Como um usuário do Simplify
  Quero que o sistema acompanhe seu próprio tempo de resposta
  Para que a performance percebida possa ser avaliada e melhorada

  Cenário: Captura do tempo de processamento da IA
    Dado que a camada de integração enviou o conteúdo para o motor externo de IA
    Quando a inferência for concluída e a resposta recebida
    Então o sistema deve calcular a diferença de tempo entre o envio e a recepção
    E armazenar o valor em milissegundos junto ao registro do processamento
```

## RNF-04: Contabilização de Volumetria Textual

**Rastreabilidade:** apoia RN-03 · **Prioridade:** Could

**Descrição:** O backend deve contar e armazenar o número total de caracteres do texto jurídico original e do texto de tradução cidadã gerado, permitindo avaliar a taxa de expansão ou compressão textual resultante da simplificação.

```gherkin
# language: pt
Funcionalidade: Contabilização de Volumetria Textual
  Como um usuário do Simplify
  Quero que o sistema registre o tamanho do texto original e do simplificado
  Para que a transformação aplicada ao documento possa ser avaliada objetivamente

  Cenário: Registro de caracteres lidos e gerados
    Dado que a tradução cidadã foi concluída com sucesso
    Quando o registro do processamento for persistido
    Então o sistema deve computar e armazenar a contagem de caracteres do texto original e do texto simplificado
```

## RNF-05: Resiliência contra Indisponibilidade de APIs Externas

**Rastreabilidade:** origem arquitetural · **Prioridade:** Must

**Descrição:** O backend deve tratar de forma estruturada quedas, timeouts de rede e esgotamento de cota da API de IA, impedindo a interrupção abrupta do servidor de aplicação e devolvendo mensagem compreensível ao usuário.

```gherkin
# language: pt
Funcionalidade: Resiliência contra Falhas de Serviços Externos
  Como um usuário do Simplify
  Quero receber um aviso claro quando o serviço estiver indisponível
  Para entender que o problema é temporário e poder tentar novamente

  Cenário: Falha de comunicação com o serviço externo de IA
    Dado que o sistema tentou contactar o serviço externo de IA e houve falha de conexão
    Quando a exceção for lançada pela camada de integração
    Então o serviço deve interceptar a falha sem interromper o processo do servidor
    E retornar ao usuário a mensagem "Serviço temporariamente indisponível. Tente novamente mais tarde."
```

## RNF-06: Acoplamento Fraco com Provedores de Modelos de Linguagem

**Rastreabilidade:** origem arquitetural; viabiliza a RN-10 ao permitir controle sobre o destino dos dados · **Prioridade:** Must

**Descrição:** A integração com o motor de inteligência artificial deve ser desenhada de forma agnóstica, por meio de inversão de dependência, permitindo substituir o fornecedor de modelo de linguagem sem exigir alterações nas regras de negócio ou nos casos de uso da aplicação.

```gherkin
# language: pt
Funcionalidade: Substituibilidade do Motor de IA
  Como um usuário do Simplify
  Quero que o sistema não dependa de um único fornecedor de IA
  Para que a ferramenta continue disponível e evolua sem depender de decisões de terceiros

  Cenário: Migração do provedor de IA
    Dado que a aplicação consome o motor de IA por meio de um contrato de abstração
    Quando a implementação concreta injetada for substituída por outro provedor
    Então os casos de uso que consomem a simplificação devem continuar operando sem alteração de código
```

## RNF-07: Legibilidade do Conteúdo Simplificado

**Rastreabilidade:** RN-03 · **Prioridade:** Should

**Descrição:** O texto gerado na "Tradução Cidadã Direta" deve atingir um nível de legibilidade compatível com leitores de escolaridade fundamental, mensurado por um índice objetivo de legibilidade adaptado ao português. O sistema deve calcular essa métrica para cada tradução gerada e armazená-la para fins de avaliação.

```gherkin
# language: pt
Funcionalidade: Legibilidade do Conteúdo Simplificado
  Como um cidadão com menor nível de escolaridade
  Quero que o texto traduzido seja realmente fácil de entender
  Para compreender o documento jurídico sem depender de conhecimento técnico prévio

  Cenário: Avaliação de legibilidade de uma tradução gerada
    Dado que o motor de IA retornou a "Tradução Cidadã Direta" de um documento
    Quando o sistema calcular o índice de legibilidade do texto gerado
    Então o valor calculado deve ser armazenado junto ao registro do documento
```

## RNF-08: Criptografia de Dados em Trânsito

**Rastreabilidade:** apoia RN-05, RN-10 · **Prioridade:** Must

**Descrição:** Toda comunicação entre cliente, backend e serviços externos (incluindo a API de IA) deve ocorrer exclusivamente sobre conexões criptografadas (HTTPS/TLS), sendo vedado o tráfego de dados em texto claro em qualquer etapa.

```gherkin
# language: pt
Funcionalidade: Criptografia de Dados em Trânsito
  Como um usuário do Simplify
  Quero que meus dados trafeguem sempre de forma criptografada
  Para que não sejam interceptados por terceiros durante o envio ou recebimento

  Cenário: Toda comunicação do sistema ocorre sobre HTTPS
    Dado que o sistema está em operação
    Então todas as rotas do backend e a comunicação com a API externa de IA devem exigir conexão HTTPS/TLS
    E nenhum tráfego de dados em texto claro deve ser permitido
```

## RNF-09: Meta de Desempenho de Resposta da IA

**Rastreabilidade:** complementa RNF-03 · **Prioridade:** Should

**Descrição:** O sistema deve retornar a tradução simplificada em até um tempo máximo aceitável para a maioria das requisições, considerando o tamanho do documento de entrada, estabelecendo um critério objetivo de sucesso/falha de desempenho.

```gherkin
# language: pt
Funcionalidade: Meta de Desempenho de Resposta
  Como um usuário do Simplify
  Quero receber a tradução em um tempo razoável
  Para não abandonar o uso da ferramenta por lentidão

  Cenário: Tempo de resposta dentro da meta estabelecida
    Dado que um documento de até 5.000 caracteres foi submetido para simplificação
    Quando o processamento for concluído
    Então o tempo total decorrido entre o envio e a resposta deve ser igual ou inferior a 15 segundos em 95% das requisições
```

## RNF-10: Prazo de Efetivação da Exclusão de Dados (LGPD)

**Rastreabilidade:** RN-09 · **Prioridade:** Must

**Descrição:** A exclusão de conta e histórico solicitada pelo usuário deve ser efetivada de forma completa e definitiva em prazo razoável, em conformidade com a LGPD.

```gherkin
# language: pt
Funcionalidade: Prazo de Efetivação da Exclusão de Dados
  Como um usuário que solicitou exclusão de conta
  Quero ter certeza de que meus dados serão realmente removidos
  Para exercer meu direito de eliminação de forma efetiva, não apenas simbólica

  Cenário: Confirmação de exclusão definitiva dentro do prazo
    Dado que um usuário confirmou a exclusão de sua conta e histórico
    Quando o prazo máximo definido pela política de retenção (ex: 30 dias) for atingido
    Então nenhum dado pessoal ou documento associado a essa conta deve permanecer acessível no sistema
```

## RNF-11: Aplicação Centralizada do Rate Limiting Anônimo

**Rastreabilidade:** RN-08 · **Prioridade:** Should

**Descrição:** A limitação de requisições por IP para usuários anônimos deve ser aplicada em uma camada única e centralizada do backend, garantindo que nenhuma rota de processamento seja acessível sem passar por essa verificação.

```gherkin
# language: pt
Funcionalidade: Aplicação Centralizada do Rate Limiting
  Como o backend do Simplify
  Quero centralizar o controle de cota de requisições anônimas em uma única camada
  Para garantir que a proteção não possa ser contornada por nenhuma rota

  Cenário: Bloqueio centralizado de requisição excedente
    Dado que um IP anônimo já atingiu a cota diária permitida
    Quando qualquer requisição de processamento chegar ao servidor vinda desse IP
    Então a camada central de rate limiting deve interceptar e bloquear a requisição antes de qualquer processamento de negócio
```

## RNF-12: Precisão Mínima da Detecção de Dados Sensíveis (PII)

**Rastreabilidade:** RN-10 · **Prioridade:** Must

**Descrição:** O mecanismo de detecção de dados pessoais deve atingir taxa mínima de acerto (recall) sobre os tipos previstos na RN-10 — CPF, CNPJ, RG, CEP, telefone e e-mail — sendo submetido a testes de validação com uma base de documentos de referência. A medição considera exclusivamente esses tipos de formato estruturado; dados de natureza semântica estão fora do escopo desta versão.

```gherkin
# language: pt
Funcionalidade: Precisão da Detecção de Dados Sensíveis
  Como um usuário do Simplify
  Quero ter confiança de que meus dados sensíveis serão corretamente identificados
  Para que a anonimização realmente proteja minha privacidade antes do envio à IA

  Cenário: Validação da taxa de acerto do mecanismo de detecção
    Dado um conjunto de documentos de teste com dados pessoais estruturados conhecidos e marcados
    Quando o mecanismo de detecção for executado sobre esse conjunto
    Então a taxa de acerto (recall) deve ser igual ou superior a 90%
```
