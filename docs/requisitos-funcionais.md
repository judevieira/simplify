# Requisitos Funcionais

> **Legenda de Prioridade (MoSCoW):** `Must` (obrigatório para o MVP) · `Should` (importante, mas não bloqueia o lançamento) · `Could` (desejável, pode ficar para uma iteração futura)
>
> Cada requisito referencia a(s) Regra(s) de Negócio (RN) que implementa, para fins de rastreabilidade.

---

## RF-01: Autenticação de Usuários e Acesso Anônimo

**Rastreabilidade:** RN-05, RN-07 · **Prioridade:** Must

**Descrição:** O sistema deve permitir o registro e a autenticação de usuários através de credenciais únicas (e-mail e senha), gerando uma sessão segura. O cadastro não é obrigatório: o usuário pode optar por utilizar o sistema em modo anônimo, com acesso a um fluxo simplificado de funcionalidades.

```gherkin
# language: pt
Funcionalidade: Autenticação de Usuários
  Como um usuário do Simplify
  Quero criar uma conta e realizar login, ou usar o sistema sem me cadastrar
  Para escolher o nível de privacidade e conveniência que faz sentido para mim

  Cenário: Cadastro de novo usuário com sucesso
    Dado que o visitante está na página de registro do sistema
    Quando ele preenche o formulário com um nome, e-mail válido, uma senha forte
    E clica no botão "Criar Conta"
    Então o sistema deve armazenar o novo perfil no banco de dados
    E redirecionar o usuário autenticado para o painel principal

  Cenário: Utilização do sistema sem realizar cadastro
    Dado que o visitante está na página inicial do sistema
    Quando ele opta pela alternativa "Continuar sem cadastro"
    Então o sistema deve liberar o acesso ao fluxo de simplificação em modo anônimo
    E não deve exigir nome, e-mail ou senha em nenhuma etapa
    E deve informar ao visitante que o histórico não será salvo neste modo

  Cenário: Tentativa de cadastro com e-mail já existente
    Dado que já existe uma conta cadastrada com o e-mail "usuario@exemplo.com"
    Quando um visitante tenta se cadastrar novamente utilizando este mesmo e-mail
    Então o sistema deve recusar o cadastro
    E exibir a mensagem "Este e-mail já está em uso. Tente fazer login."
```

---

## RF-02: Entrada de Texto Direta via Interface (Chat)

**Rastreabilidade:** RN-01 · **Prioridade:** Must

**Descrição:** O sistema deve disponibilizar um componente de caixa de texto expansível na interface principal para que o usuário possa digitar ou colar conteúdos jurídicos textuais diretamente.

```gherkin
# language: pt
Funcionalidade: Entrada de Texto Direta
  Como um usuário do Simplify
  Quero colar um parágrafo jurídico diretamente na caixa de chat
  Para obter uma tradução rápida sem precisar anexar arquivos

  Cenário: Envio de texto jurídico bruto para simplificação
    Dado que o usuário está na área de trabalho principal
    Quando ele insere o texto "Fica estipulado o prazo peremptório de dez dias..."
    E clica no botão de comando "Enviar"
    Então o frontend deve validar que o campo não está vazio
    E encaminhar os dados textuais brutos para a API de processamento do backend

  Cenário: Tentativa de envio com campo de texto vazio
    Dado que o usuário está na área de trabalho principal
    Quando ele clica no botão de comando "Enviar" sem digitar nenhum conteúdo
    Então o frontend deve impedir o envio da requisição
    E manter o botão de comando "Enviar" desabilitado até que haja conteúdo digitado
```

---

## RF-03: Submissão Multimodal de Arquivos e Imagens

**Rastreabilidade:** RN-01 · **Prioridade:** Must

**Descrição:** O sistema deve fornecer um mecanismo de upload (drag-and-drop ou clique) que permita anexar documentos nos formatos `.pdf` e `.docx` ou imagens nos formatos `.jpeg`, `.jpg` e `.png`.

```gherkin
# language: pt
Funcionalidade: Submissão Multimodal de Arquivos
  Como um usuário do Simplify
  Quero anexar documentos digitais ou fotos de notificações
  Para que o sistema processe arquivos volumosos ou escaneados

  Cenário: Upload de imagem de documento dentro dos limites regulamentares
    Dado que o usuário clicou no ícone de anexos na interface de chat
    Quando ele seleciona o arquivo "notificacao_extrajudicial.jpg" com tamanho de 2MB
    Então o frontend deve validar que a extensão e o tamanho são permitidos
    E anexar visualmente o arquivo ao balão de mensagem
    E habilitar o botão de envio para transmissão do arquivo
```

---

## RF-04: Restrição e Bloqueio de Arquivos Inválidos

**Rastreabilidade:** RN-01 · **Prioridade:** Must

**Descrição:** O frontend da aplicação deve interceptar e rejeitar imediatamente qualquer tentativa de upload de arquivos que não correspondam estritamente às extensões autorizadas (`.pdf`, `.docx`, `.jpeg`, `.jpg`, `.png`) ou que ultrapassem o limite de 5MB, exibindo um alerta em tela.

```gherkin
# language: pt
Funcionalidade: Restrição de Arquivos Inválidos
  Como um usuário do Simplify
  Quero ser avisado imediatamente quando um arquivo não é aceito
  Para corrigir minha submissão sem depender de tentativa e erro

  Cenário: Tentativa de upload de extensão proibida
    Dado que o usuário abriu a janela de upload de arquivos
    Quando ele tenta anexar o arquivo "script_malicioso.exe"
    Então o sistema deve recusar o anexo imediatamente
    E exibir a mensagem de erro "Formato de arquivo não suportado. Permita apenas PDF, DOCX ou Imagens."
    E o botão de envio deve permanecer desabilitado

  Cenário: Tentativa de upload de arquivo válido acima do limite de tamanho
    Dado que o usuário abriu a janela de upload de arquivos
    Quando ele tenta anexar o arquivo "contrato_completo.pdf" com 8MB
    Então o sistema deve recusar o anexo imediatamente
    E exibir a mensagem de erro "Arquivo excede o limite de 5MB permitido."
    E o botão de envio deve permanecer desabilitado
```

---

## RF-05: Tratamento de Entradas Vazias ou Ilegíveis

**Rastreabilidade:** apoia RN-02 · **Prioridade:** Should

**Descrição:** O sistema deve interceptar submissões cujo conteúdo textual esteja vazio ou não contenha palavras reconhecíveis (sequências de caracteres aleatórios), solicitando que o usuário reenvie o conteúdo. A extensão do texto **não** é critério de rejeição: trechos curtos com teor jurídico legítimo — como uma cláusula isolada ou a menção a um prazo processual — devem seguir normalmente para processamento. A avaliação sobre a natureza jurídica do conteúdo é responsabilidade do RF-11.

```gherkin
# language: pt
Funcionalidade: Tratamento de Entradas Vazias ou Ilegíveis
  Como um usuário do Simplify
  Quero ser orientado quando meu texto não contém conteúdo aproveitável
  Para saber como corrigir minha submissão e obter uma tradução útil

  Cenário: Usuário envia sequência de caracteres sem palavras reconhecíveis
    Dado que o usuário está na tela de chat
    Quando ele digita "asdkjhaskd kjhasd" e clica em enviar
    Então o sistema deve interceptar a mensagem antes de acionar a Inteligência Artificial
    E retornar a resposta "Não consegui identificar um conteúdo legível neste trecho. Por favor, envie o texto do documento ou anexe o arquivo para que eu possa te ajudar!"

  Cenário: Trecho jurídico curto é aceito para processamento
    Dado que o usuário está na tela de chat
    Quando ele envia o texto "O prazo para contestação é de 15 dias úteis."
    Então o sistema não deve rejeitar a submissão por sua extensão
    E deve encaminhar o conteúdo normalmente para as etapas seguintes de processamento
```

---

## RF-06: Extração Automatizada de Conteúdo Textual

**Rastreabilidade:** apoia RN-01 · **Prioridade:** Must

**Descrição:** O backend deve interceptar os arquivos ou imagens submetidos e realizar o processamento de extração do texto contido neles (leitura de metadados ou OCR) antes de invocar a camada da Inteligência Artificial.

```gherkin
# language: pt
Funcionalidade: Extração de Conteúdo Textual
  Como um usuário do Simplify
  Quero que o texto do meu documento seja extraído automaticamente
  Para não precisar digitar manualmente o conteúdo de arquivos ou imagens

  Cenário: Processamento e extração de texto de arquivo PDF
    Dado que o endpoint de simplificação recebeu o buffer binário do arquivo "contrato.pdf"
    Quando o serviço interno de parsing de documentos for acionado pelo controller
    Então o sistema deve extrair o texto integral contido nas páginas do PDF
    E converter esse conteúdo em uma cadeia de caracteres (string) limpa

  Cenário: Falha na extração de texto de um arquivo ilegível
    Dado que o endpoint de simplificação recebeu o buffer binário de uma imagem sem texto legível
    Quando o serviço interno de OCR for acionado pelo controller
    E não conseguir identificar nenhum conteúdo textual reconhecível
    Então o sistema deve interromper o processamento antes de acionar a Inteligência Artificial
    E retornar ao usuário a mensagem "Não conseguimos extrair texto legível deste arquivo. Tente enviar uma imagem mais nítida ou o documento original."
```

---

## RF-07: Exibição Estruturada da Resposta da IA

**Rastreabilidade:** RN-03 · **Prioridade:** Must

**Descrição:** O sistema deve renderizar o retorno do processamento de forma segmentada na interface, exibindo claramente a "Tradução Cidadã Direta" em destaque e, logo abaixo, os blocos de "Resumo Executivo", "Ações e Prazos" e o "Glossário Técnico" (este último oculto por padrão).

```gherkin
# language: pt
Funcionalidade: Exibição Estruturada da Resposta
  Como um usuário do Simplify
  Quero visualizar a resposta dividida em seções visuais lógicas
  Para compreender o documento por etapas e de forma didática

  Cenário: Renderização bem-sucedida do payload estruturado da IA
    Dado que o frontend recebeu o payload estruturado vindo do backend
    Quando a tela de chat for atualizada com a nova mensagem de resposta
    Então a interface deve exibir a "Tradução Cidadã Direta" como bloco principal
    E renderizar as seções de "Resumo" e "Ações e Prazos" logo abaixo
    E manter o componente sanfona (accordion) do "Glossário Técnico" fechado por padrão

  Cenário: Recebimento de payload incompleto do backend
    Dado que o frontend recebeu um payload de resposta sem a seção de "Resumo Executivo"
    Quando a tela de chat for atualizada com a nova mensagem de resposta
    Então a interface deve exibir normalmente as seções disponíveis
    E omitir de forma graciosa a seção ausente, sem quebrar a renderização da tela
```

---

## RF-08: Cache Global por Hash de Conteúdo

**Rastreabilidade:** RN-04 · **Prioridade:** Should

**Descrição:** O backend deve calcular um hash do conteúdo textual de entrada (já extraído) e verificar se já existe um registro de tradução associado a esse hash. Em caso positivo, o sistema deve retornar a tradução armazenada, sem realizar nova chamada à API externa de IA. O registro de cache não deve conter qualquer vínculo com o usuário ou sessão que originou a requisição, sendo aplicável tanto a requisições autenticadas quanto anônimas.

```gherkin
# language: pt
Funcionalidade: Cache Global por Hash de Conteúdo
  Como um usuário do Simplify
  Quero receber traduções de conteúdos já processados de forma quase instantânea
  Para não esperar um novo processamento de IA para um texto que já foi traduzido antes

  Cenário: Requisição de texto já processado anteriormente (usuário autenticado)
    Dado que o hash do texto "Sentença homologada de divórcio..." já possui um registro de tradução salvo
    Quando um usuário autenticado submete exatamente este mesmo conteúdo para simplificação
    Então o backend deve calcular o hash do conteúdo recebido
    E localizar o registro de tradução correspondente sem acionar a API externa de IA
    E vincular a tradução recuperada ao histórico deste usuário

  Cenário: Requisição de texto já processado anteriormente (sessão anônima)
    Dado que o hash de um determinado conteúdo já possui um registro de tradução salvo
    Quando um usuário em modo anônimo submete exatamente este mesmo conteúdo
    Então o backend deve retornar a tradução correspondente ao hash
    E não deve registrar qualquer vínculo entre essa requisição e o usuário anônimo
```

---

## RF-09: Apresentação do Histórico Cronológico do Usuário

**Rastreabilidade:** RN-05 · **Prioridade:** Must

**Descrição:** O sistema deve fornecer uma vista exclusiva onde o usuário autenticado possa listar e acessar todas as suas interações e simplificações passadas, restrita exclusivamente aos registros de sua própria autoria.

```gherkin
# language: pt
Funcionalidade: Histórico Cronológico do Usuário
  Como um usuário do Simplify
  Quero acessar meu histórico de uso
  Para rever documentos que simplifiquei em sessões passadas

  Cenário: Carregamento do painel de histórico de simplificações
    Dado que o usuário autenticado clicou na opção "Meu Histórico" localizada no menu lateral
    Quando o frontend efetuar a requisição de consulta ao histórico
    Então o backend deve filtrar os registros exclusivamente pelo identificador do usuário autenticado
    E a tela deve renderizar uma lista de cartões contendo o título e a data de cada documento
    E ordenar os registros a partir da data de criação mais recente (ordem cronológica reversa)

  Cenário: Tentativa de acesso a histórico de outro usuário
    Dado que um usuário autenticado tenta consultar o histórico informando o identificador de outra conta
    Quando a requisição chega ao backend
    Então o sistema deve recusar o acesso
    E retornar um erro de autorização, sem expor qualquer dado do outro usuário
```

---

## RF-10: Exibição do Aviso de Transparência e Limitação da IA

**Rastreabilidade:** RN-06 · **Prioridade:** Must

**Descrição:** O sistema deve exibir, junto a toda simplificação apresentada, um aviso fixo e visível informando que o conteúdo foi gerado por inteligência artificial e que não substitui a orientação de um advogado.

```gherkin
# language: pt
Funcionalidade: Exibição do Aviso de Transparência
  Como um usuário do Simplify
  Quero ser informado das limitações da ferramenta
  Para não confundir a simplificação com uma orientação jurídica formal

  Cenário: Exibição do aviso legal junto à resposta simplificada
    Dado que o backend retornou uma tradução simplificada ao frontend
    Quando a tela de chat renderizar a resposta
    Então o sistema deve exibir, de forma visível e não removível, o aviso "Este conteúdo foi gerado por inteligência artificial e não substitui a análise de um advogado"
```

---

## RF-11: Rejeição de Conteúdo Não Jurídico

**Rastreabilidade:** RN-12 · **Prioridade:** Must

**Descrição:** O sistema deve validar se o conteúdo submetido — ainda que compreensível e bem formado — possui natureza jurídica. Essa avaliação é realizada pelo motor de IA, que retorna o campo `is_juridico` na mesma chamada de tradução. Caso o conteúdo não pertença ao escopo jurídico, o sistema deve rejeitar o processamento e informar o usuário sobre a finalidade da ferramenta. A avaliação considera exclusivamente o **teor** do conteúdo, nunca sua extensão: trechos curtos com conteúdo jurídico legítimo devem ser aceitos.

```gherkin
# language: pt
Funcionalidade: Rejeição de Conteúdo Não Jurídico
  Como um usuário do Simplify
  Quero receber um aviso claro quando meu conteúdo não for compatível com a finalidade da ferramenta
  Para entender rapidamente o motivo da rejeição e ajustar minha submissão

  Cenário: Usuário envia texto compreensível, porém não jurídico
    Dado que o usuário está na tela de chat
    Quando ele envia o texto integral de uma receita culinária
    Então o motor de IA deve retornar o campo "is_juridico" com valor falso
    E o sistema deve encerrar o fluxo sem gravar o resultado no cache
    E retornar a mensagem "Este conteúdo não parece ser de natureza jurídica. O Simplify é especializado na tradução de documentos legais."

  Cenário: Usuário envia mensagem informal sem teor jurídico
    Dado que o usuário está na tela de chat
    Quando ele envia o texto "mandei o contrato ontem para"
    Então o motor de IA deve retornar o campo "is_juridico" com valor falso
    E o sistema deve informar que o conteúdo não possui natureza jurídica identificável

  Cenário: Trecho jurídico curto é aceito para tradução
    Dado que o usuário está na tela de chat
    Quando ele envia o texto "Fica o réu condenado ao pagamento de multa de R$ 5.000,00."
    Então o motor de IA deve retornar o campo "is_juridico" com valor verdadeiro
    E o sistema deve prosseguir normalmente com a simplificação do conteúdo
```

---

## RF-12: Aceite de Termos de Uso

**Rastreabilidade:** RN-13 · **Prioridade:** Must

**Descrição:** O sistema deve exigir a confirmação de ciência e aceite dos Termos de Uso antes de permitir o processamento de qualquer conteúdo, tanto para usuários autenticados quanto anônimos.

```gherkin
# language: pt
Funcionalidade: Aceite de Termos de Uso
  Como um usuário do Simplify
  Quero ser informado das condições de uso antes de enviar um documento
  Para estar ciente das limitações e responsabilidades da ferramenta

  Cenário: Aceite dos termos libera o envio do conteúdo
    Dado que o sistema exibiu os Termos de Uso ao usuário
    Quando ele confirma explicitamente o aceite
    Então o sistema deve liberar o envio de conteúdo para simplificação
    E registrar a data e hora do aceite

  Cenário: Primeira tentativa de envio sem aceite prévio dos termos
    Dado que o usuário nunca aceitou os Termos de Uso nesta conta ou sessão
    Quando ele tenta enviar um conteúdo para simplificação
    Então o sistema deve exibir os Termos de Uso e bloquear o envio
    E somente liberar o processamento após o usuário confirmar o aceite explícito
```

---

## RF-13: Anonimização de Dados Sensíveis Pré-Envio à IA

**Rastreabilidade:** RN-10 · **Prioridade:** Must

**Descrição:** Antes de enviar o conteúdo extraído à API externa de IA, o backend deve identificar e substituir dados pessoais sensíveis (CPF, RG, dados de saúde, informações de processos criminais) por marcadores neutros. A substituição pelos valores originais deve ocorrer localmente, após o retorno da IA, antes da exibição ao usuário.

```gherkin
# language: pt
Funcionalidade: Anonimização de Dados Sensíveis
  Como um usuário do Simplify
  Quero que meus dados pessoais sensíveis sejam protegidos antes do envio à IA
  Para preservar minha privacidade, já que esses dados são irrelevantes à tradução

  Cenário: Documento contendo CPF é processado
    Dado que o texto extraído contém o trecho "CPF nº 123.456.789-00"
    Quando o backend prepara o conteúdo para envio à API externa de IA
    Então o sistema deve substituir o CPF por um marcador neutro do tipo "[DADO_PESSOAL_1]"
    E enviar apenas a versão anonimizada à API externa
    E, ao receber a tradução, reinserir localmente o valor original no lugar do marcador antes de exibir ao usuário
```

---

## RF-14: Mecanismo de Feedback do Usuário

**Rastreabilidade:** RN-11 · **Prioridade:** Could

**Descrição:** O sistema deve disponibilizar um mecanismo simples (ex: positivo/negativo) para que o usuário sinalize sua satisfação com uma tradução recebida.

```gherkin
# language: pt
Funcionalidade: Mecanismo de Feedback
  Como um usuário do Simplify
  Quero sinalizar se uma tradução ficou boa ou ruim
  Para contribuir com a melhoria contínua da ferramenta

  Cenário: Usuário sinaliza satisfação com uma tradução
    Dado que o usuário recebeu uma simplificação na tela de chat
    Quando ele clica no botão de feedback positivo associado àquela resposta
    Então o sistema deve registrar o feedback vinculado àquela tradução
    E exibir uma confirmação de que o retorno foi recebido

  Cenário: Usuário sinaliza insatisfação com uma tradução
    Dado que o usuário recebeu uma simplificação na tela de chat
    Quando ele clica no botão de feedback negativo associado àquela resposta
    Então o sistema deve registrar o feedback vinculado àquela tradução
    E exibir uma confirmação de que o retorno foi recebido
```

---

## RF-15: Exclusão de Conta e Histórico

**Rastreabilidade:** RN-09 · **Prioridade:** Must

**Descrição:** O sistema deve permitir que o usuário autenticado solicite a exclusão definitiva de sua conta e de todo o histórico associado.

```gherkin
# language: pt
Funcionalidade: Exclusão de Conta e Histórico
  Como um usuário do Simplify
  Quero excluir minha conta e meu histórico
  Para exercer meu direito de eliminação de dados pessoais

  Cenário: Solicitação de exclusão de conta
    Dado que o usuário autenticado acessou as configurações de conta
    Quando ele confirma a opção "Excluir minha conta e histórico"
    Então o sistema deve remover permanentemente o perfil e todos os registros de histórico associados
    E encerrar a sessão ativa do usuário

  Cenário: Tentativa de exclusão sem confirmação explícita
    Dado que o usuário autenticado acessou as configurações de conta
    Quando ele clica em "Excluir minha conta e histórico" mas não confirma o aviso de segurança subsequente
    Então o sistema não deve realizar nenhuma exclusão
    E manter a conta e o histórico intactos
```

---

## RF-16: Limitação de Requisições Anônimas (Rate Limiting)

**Rastreabilidade:** RN-08 · **Prioridade:** Should

**Descrição:** O sistema deve impor uma cota diária de requisições por endereço IP para usuários não autenticados, bloqueando novas submissões ao atingir o limite.

```gherkin
# language: pt
Funcionalidade: Limitação de Requisições Anônimas
  Como um usuário anônimo do Simplify
  Quero utilizar o sistema dentro de uma cota diária de uso
  Para que o serviço se mantenha disponível e protegido contra abuso

  Cenário: Usuário anônimo dentro da cota diária de requisições
    Dado que o endereço IP do visitante ainda não atingiu o limite diário de requisições
    Quando ele envia um conteúdo para simplificação
    Então o sistema deve processar a requisição normalmente

  Cenário: Usuário anônimo atinge a cota diária de requisições
    Dado que o endereço IP do visitante já atingiu o limite diário de requisições permitidas
    Quando ele tenta enviar mais um conteúdo para simplificação
    Então o sistema deve recusar a requisição
    E informar que o limite diário foi atingido, sugerindo a criação de uma conta para uso sem essa restrição
```

---

## RF-17: Perguntas de Esclarecimento sobre os Documentos da Conversa

**Rastreabilidade:** RN-06, RN-10, RN-14 · **Prioridade:** Should

**Descrição:** O usuário autenticado deve poder fazer perguntas de esclarecimento sobre os documentos de uma conversa, num chat que fica salvo na própria conversa e pode ser retomado a qualquer momento. O sistema deve responder apenas a perguntas que solicitem **definição de termos jurídicos**, **explicação ou localização de trechos dos documentos** ou **consequências que os próprios documentos preveem**, sempre em linguagem simples e didática, adequada ao público de menor escolaridade. Termos técnicos citados do documento devem ser explicados na própria resposta.

Perguntas que demandem análise do caso concreto — avaliação de validade ou abusividade, projeção de consequências além do que o documento escreve ou recomendação de conduta — devem ser recusadas, com orientação para que o usuário procure assistência jurídica qualificada, incluindo alternativas gratuitas. Perguntas sem relação com os documentos ou com termos jurídicos também são recusadas. Numa pergunta mista, a parte permitida é respondida e a vedada é recusada.

As respostas se baseiam **em todos os documentos da conversa**, indicando de qual documento vem cada informação quando houver mais de um. As **últimas 10 perguntas e respostas** da conversa também são enviadas, apenas para entender a que a pergunta se refere (ex.: "e ele paga o quê?"); a fonte da resposta são sempre os documentos. Quando a informação não está nos documentos, o sistema diz isso, sem inventar, e essa resposta não conta como recusa.

Nenhum dado pessoal estruturado vai para o serviço de IA, nem os dos documentos nem os digitados na pergunta (RN-10). O chat não está disponível para sessões anônimas, que não têm conversa salva (RN-07).

> *Nota de versionamento (fase 8): antes, as perguntas se baseavam "exclusivamente no documento já processado", uma pergunta por documento. Passaram a pertencer à conversa e a considerar todos os seus documentos e o histórico recente. Também entraram a categoria de consequências previstas no documento (RN-06), o tratamento de perguntas mistas e de informação ausente, e a exigência de autenticação.*

```gherkin
# language: pt
Funcionalidade: Perguntas de Esclarecimento sobre o Documento
  Como um cidadão leigo na plataforma
  Quero poder perguntar o significado de termos e trechos que não entendi
  Para compreender melhor o documento sem precisar de conhecimento técnico prévio

  Cenário: Usuário pergunta a definição de um termo jurídico
    Dado que o usuário recebeu a simplificação de um documento
    Quando ele pergunta "o que significa contrato de locação?"
    Então o sistema deve responder com uma definição didática do termo em linguagem simples
    E manter o aviso de transparência sobre o uso de inteligência artificial

  Cenário: Usuário pede explicação de um trecho do documento
    Dado que o usuário recebeu a simplificação de um documento contendo uma cláusula quarta
    Quando ele pergunta "me explique a cláusula 4"
    Então o sistema deve reexplicar o trecho correspondente do documento de forma ainda mais simples
    E não deve introduzir informações que não estejam presentes no documento submetido

  Cenário: Usuário solicita avaliação sobre o caso concreto
    Dado que o usuário recebeu a simplificação de um contrato
    Quando ele pergunta "essa cláusula é abusiva?"
    Então o sistema deve recusar a resposta
    E informar que a avaliação depende de um profissional habilitado
    E orientar o usuário sobre alternativas de assistência jurídica gratuita, como a Defensoria Pública

  Cenário: Usuário solicita recomendação de conduta
    Dado que o usuário recebeu a simplificação de um documento
    Quando ele pergunta "devo assinar esse contrato?"
    Então o sistema deve recusar a resposta
    E orientar o usuário a buscar assistência jurídica qualificada antes de tomar qualquer decisão

  Cenário: Usuário pergunta uma consequência que o documento prevê
    Dado que a conversa contém um contrato que prevê multa de 10% por atraso
    Quando ele pergunta "o que acontece se eu atrasar o aluguel?"
    Então o sistema deve informar a multa, apresentando-a como o que o contrato prevê
    E não deve afirmar o que vai acontecer no caso da pessoa

  Cenário: Usuário pede uma previsão além do que o documento escreve
    Dado que a conversa contém uma notificação que menciona ação de despejo
    Quando ele pergunta "vou ser despejado?"
    Então o sistema deve recusar a previsão e orientar a buscar assistência jurídica
    E pode informar o que a notificação prevê

  Cenário: Usuário faz uma pergunta que depende da anterior
    Dado que o usuário perguntou "quem é a locadora do contrato?" e recebeu a resposta
    Quando ele pergunta "e qual é o CPF dela?"
    Então o sistema deve entender que "dela" se refere à locadora
    E responder com o CPF que consta no documento

  Cenário: Usuário compara documentos da mesma conversa
    Dado que a conversa contém um contrato e uma notificação
    Quando ele pergunta "a multa por atraso da notificação é a mesma do contrato?"
    Então o sistema deve responder com base nos dois documentos, indicando de qual vem cada informação

  Cenário: A informação pedida não está nos documentos
    Dado que nenhum documento da conversa informa o número da conta bancária
    Quando ele pergunta "qual é o número da conta para pagar?"
    Então o sistema deve dizer que os documentos não trazem essa informação
    E não deve inventá-la

  Cenário: Conversa sem documentos
    Dado que a conversa ainda não tem nenhum documento
    Quando o usuário envia uma pergunta
    Então o sistema deve pedir que ele envie um documento antes de perguntar
```
