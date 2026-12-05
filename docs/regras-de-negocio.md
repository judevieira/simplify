# Regras de Negócio

## RN-01: Restrição e Validação de Formatos de Entrada

O sistema deve aceitar a submissão de conteúdo jurídico exclusivamente por meio de três modalidades de entrada: texto digitalizado/bruto, arquivos de documentos digitais e arquivos de imagens de documentos.

- Os formatos de arquivos aceitos limitam-se estritamente a `.pdf` e `.docx` para documentos, e `.jpeg`, `.jpg` e `.png` para imagens.
- O tamanho máximo permitido para qualquer arquivo individualizado submetido não deve exceder o limite de 5 megabytes (5MB).
- Documentos PDF podem conter no máximo 20 (vinte) páginas escaneadas, isto é, páginas sem texto digital que precisam passar por reconhecimento óptico de caracteres (OCR). Páginas com texto digital não contam para esse limite. O valor foi definido a partir do tempo medido de OCR (cerca de 3,5 segundos por página) e do tempo de resposta tolerável, e pode ser ajustado conforme o uso real.

## RN-02: Garantia de Preservação do Sentido Legal (Fidelidade)

O motor de inteligência artificial generativa fica expressamente proibido de alterar, omitir, mitigar ou distorcer o sentido jurídico original das cláusulas contratuais, notificações, petições ou decisões contidas no documento de entrada. Todas as obrigações fundamentais, direitos, penalidades, multas e prazos peremptórios originalmente estipulados devem ser integralmente mantidos e identificáveis na versão simplificada do texto.

## RN-03: Diretrizes de Estruturação e Apresentação do Conteúdo Simplificado

Toda simplificação de conteúdo jurídico gerada pelo sistema deve ser apresentada ao usuário final seguindo, de forma mandatória, uma estrutura sequencial dividida em duas grandes áreas centrais:

1. **Área de Tradução Cidadã Direta (Núcleo Principal):** Esta seção deve conter a reescrita integral do texto jurídico de entrada de forma legível, fluida e acessível para leigos. Fica proibida a redução drástica ou a eliminação de trechos sob o pretexto de resumo nesta etapa; o motor de inferência deve converter o vocabulário e a estrutura gramatical complexa ("juridiquês") mantendo a extensão e a mensagem original do documento de forma compreensível.
2. **Área de Consolidação e Metadados (Abaixo do Núcleo):** Exibida logo após a Tradução Direta, esta seção deve conter parágrafos específicos que facilitem a compreensão do cidadão, estruturada em:
   - **Resumo Executivo:** Um parágrafo conciso que sintetize a essência, o objetivo e o impacto macro daquele documento na vida do usuário.
   - **Ações e Prazos:** Identificação explícita e destacada de providências obrigatórias que o usuário precisa tomar e suas respectivas datas limite (se houverem no texto original).
   - **Glossário Técnico Consultivo:** Uma listagem com a tradução didática dos termos técnicos e jargões originais que não puderam ser removidos. Esta subseção deve ser configurada na interface como um componente opcional, ficando oculta por padrão e sendo expandida apenas caso o usuário deseje realizar a consulta detalhada.

Esta estrutura descreve a resposta inicial à submissão de um documento. Perguntas de esclarecimento posteriores, previstas na RN-06, constituem interações distintas e não seguem este formato.

## RN-04: Política de Cache Global Desvinculado de Identidade

O sistema deve aplicar uma política de cache global de traduções, indexado por hash do conteúdo textual de entrada, e não por identidade do usuário ou sessão. Caso o conteúdo seja semanticamente idêntico a um registro já processado, o sistema deve reaproveitar a tradução existente, dispensando nova chamada à API externa de IA.

O hash deve ser calculado sobre o conteúdo **já anonimizado**, conforme a RN-10, de modo que documentos-modelo idênticos que difiram apenas em dados pessoais produzam correspondência no cache. Como consequência, o registro armazenado contém exclusivamente marcadores neutros, jamais dados pessoais reais.

Esta política se aplica também a requisições anônimas, observado o disposto na RN-07.

## RN-05: Isolamento Qualitativo e Governança de Histórico (Privacidade)

Os dados textuais extraídos e suas respectivas simplificações geradas constituem informações de propriedade exclusiva do usuário que realizou a submissão. O sistema deve impor regras rígidas de governança de dados para assegurar que um usuário devidamente autenticado só possua autorização para consultar, listar ou visualizar o seu próprio histórico cronológico, impossibilitando a exposição cruzada de documentos entre contas distintas.

## RN-06: Delimitação de Atuação e Transparência

O escopo de atuação da Inteligência Artificial deve restringir-se à simplificação e ao esclarecimento de textos jurídicos, sendo vedada a geração de pareceres interpretativos, consultorias, opiniões ou direcionamentos estratégicos/legais sobre o caso concreto do usuário.

Dentro desse limite, o sistema pode responder a perguntas do usuário que se enquadrem exclusivamente nas seguintes categorias:

1. **Definição de termos jurídicos:** explicação didática do significado de vocabulário técnico (ex: "o que é contrato de locação?", "o que significa prazo peremptório?").
2. **Esclarecimento sobre o conteúdo do documento:** explicação, em linguagem ainda mais simples, de trechos já presentes no documento submetido (ex: "me explique a cláusula 4", "onde o documento fala sobre multa?").
3. **Consequências previstas no próprio documento:** relato do que o documento escreve sobre uma situação, apresentado como previsão do documento e não como desfecho do caso da pessoa (ex: "o que acontece se eu atrasar?" quando o contrato prevê multa por atraso → "o contrato prevê multa de 10%...").

Fica expressamente vedada a resposta a perguntas que demandem análise do caso concreto, avaliação de validade ou abusividade, projeção de consequências jurídicas além do que o documento escreve ou recomendação de conduta (ex: "isso é abusivo?", "vou ser despejado?", "devo assinar?"). Nesses casos, o sistema deve recusar a resposta e orientar o usuário a procurar assistência jurídica qualificada, incluindo alternativas gratuitas como a Defensoria Pública.

Quando uma pergunta misturar uma parte permitida e uma vedada (ex: "o que é purgar a mora e vale a pena eu pagar?"), o sistema responde a parte permitida, recusa a outra e registra a interação como recusa.

> *Nota de versionamento (fase 8): incluída a categoria 3. Antes, "o que acontece se eu não pagar?" era exemplo de pergunta vedada. Recusar repetir uma consequência que a própria tradução já mostra (a multa prevista no contrato, por exemplo) seria incoerente; a fronteira passou a ser o texto do documento: o que ele prevê pode ser dito, o que vai além dele (prever o desfecho do caso) continua vedado. Também passou a ser regra explícita o tratamento de perguntas mistas.*

A exibição de aviso de transparência é obrigatória, mas **não** constitui autorização para emitir opinião: o aviso complementa a restrição de escopo, não a substitui. Toda simplificação exibida deve conter aviso mandatório, explícito e de fácil visualização, informando que o conteúdo foi processado por inteligência artificial generativa e que a ferramenta não substitui a análise, o parecer e a assessoria formal de um advogado devidamente registrado na Ordem dos Advogados do Brasil (OAB).

> *Nota de versionamento: esta regra resulta da consolidação das antigas RN-06 (delimitação de atuação) e RN-07 (transparência), que tratavam de aspectos complementares do mesmo limite. As regras subsequentes foram renumeradas.*

## RN-07: Privacidade por Padrão (Privacy by Design) para Requisições Anônimas

O sistema deve disponibilizar um fluxo de utilização simplificada para usuários que acessem a plataforma de forma anônima (sem autenticação). Para garantir a privacidade por padrão, o backend fica expressamente proibido de persistir qualquer registro que vincule uma sessão anônima ao conteúdo submetido — o que abrange histórico, conversas e avaliações de qualidade.

O armazenamento de uma tradução no cache global previsto na RN-04 **não** configura persistência de sessão anônima, uma vez que o registro é indexado por hash de conteúdo anonimizado e não guarda qualquer referência ao usuário, à sessão ou ao endereço de origem da requisição. O conteúdo passa a existir de forma desvinculada de qualquer identidade, sendo impossível reconstituir quem o submeteu.

## RN-08: Limitação de Carga (Rate Limiting) para Requisições Anônimas

O sistema deve impor uma barreira de cota diária (limitação de requisições por IP) para usuários não autenticados. Essa restrição visa proteger o servidor contra ataques de negação de serviço e mitigar o esgotamento precoce de tokens financeiros ou cotas de uso da API externa de IA.

O endereço IP utilizado para o controle de cota deve ser armazenado sob hash, dado que constitui dado pessoal nos termos da LGPD.

## RN-09: Direito de Exclusão de Conta e Histórico (LGPD)

O usuário autenticado deve ter o direito de solicitar, a qualquer momento, a exclusão definitiva de sua conta e de todo o histórico de documentos e traduções associado, em conformidade com a Lei Geral de Proteção de Dados (LGPD). A exclusão deve ser irreversível e efetivada em prazo razoável definido pelo sistema.

## RN-10: Anonimização de Dados Sensíveis Antes do Envio à API Externa

O sistema deve identificar e anonimizar dados pessoais presentes no documento antes de submetê-lo à API externa de inferência de IA, uma vez que tais dados são irrelevantes para a finalidade de leitura e tradução do texto. A reinserção dos valores originais deve ocorrer localmente, após o retorno da IA, sem exposição ao serviço de terceiro.

O escopo da anonimização abrange os dados pessoais de **formato estruturado e determinístico**, a saber: CPF, CNPJ, RG, CEP, telefone e e-mail. Tais dados possuem padrão sintático fixo, o que permite detecção confiável e verificável.

Ficam expressamente **fora do escopo** desta versão a detecção de nomes de pessoas, endereços por extenso e demais dados de natureza semântica, cuja identificação depende de análise contextual e exigiria recursos de reconhecimento de entidades nomeadas (NER). Esta delimitação é deliberada e está registrada como trabalho futuro.

## RN-11: Mecanismo de Feedback de Qualidade

O sistema deve disponibilizar um mecanismo simples para que o usuário **autenticado** sinalize inconsistências ou insatisfação com uma tradução gerada. Os registros de feedback devem ser utilizados para fins de controle de qualidade e revisão, podendo servir como insumo para eventuais processos futuros de aprimoramento do modelo, não sendo, contudo, utilizados para re-treinamento automático na versão atual do sistema.

O mecanismo não se estende a sessões anônimas, uma vez que a avaliação pressupõe vínculo com um registro de histórico, cuja persistência é vedada pela RN-07.

## RN-12: Rejeição de Conteúdo Não Jurídico

O sistema deve realizar uma validação de escopo sobre o conteúdo submetido, rejeitando e notificando o usuário quando o documento não apresentar características de natureza jurídica, evitando o processamento indevido de conteúdo fora da finalidade da ferramenta.

A validação é atribuição do motor de Inteligência Artificial, que se manifesta sobre a natureza jurídica do conteúdo na mesma requisição em que produz a simplificação. A avaliação deve considerar exclusivamente o **teor** do conteúdo, jamais sua extensão: trechos curtos de conteúdo jurídico legítimo — uma cláusula isolada, a menção a um prazo processual — devem ser aceitos normalmente.

Conteúdo rejeitado por não ser jurídico não deve ser gravado no cache global.

## RN-13: Aceite de Termos de Uso

O sistema deve exigir a confirmação de ciência e aceite dos Termos de Uso — incluindo as limitações previstas em RN-06 — antes de permitir o processamento de qualquer documento, mesmo em fluxo anônimo.

## RN-14: Organização de Documentos em Conversas

Os documentos submetidos por usuários autenticados devem ser organizados em **conversas**, equivalentes a pastas, que também abrigam o chat de perguntas de esclarecimento sobre seus documentos (RF-17).

- Ao enviar um documento **sem** uma conversa aberta, o sistema cria automaticamente uma conversa nova, intitulada com o assunto do documento; ao enviar **com** uma conversa aberta, o documento é adicionado a ela. Cabe ao usuário decidir quais documentos pertencem a uma mesma conversa, não devendo o sistema inferir relação entre eles.
- A **tradução** de cada documento é feita de forma **independente**: os demais documentos da mesma conversa não são fornecidos como contexto ao motor de IA nesse fluxo. Esta independência é condição para o funcionamento do cache previsto na RN-04, que exige que uma mesma entrada produza sempre a mesma saída.
- As **perguntas de esclarecimento**, ao contrário, consideram a conversa inteira: todos os documentos da conversa e as últimas perguntas e respostas feitas nela. Esse fluxo não usa cache, o que permite o contexto compartilhado sem afetar a RN-04.
- A interface deve deixar clara essa diferença: a tradução de um documento não considera os outros documentos da conversa; o chat de perguntas considera.

Sessões anônimas não produzem conversas persistidas, conforme a RN-07.

> *Nota de versionamento (fase 8): a conversa deixou de ser um agrupamento "exclusivamente organizacional". Antes, nenhum fluxo usava os outros documentos da conversa como contexto. Agora o chat de perguntas usa, para se comportar como um assistente conversacional (é possível comparar documentos e fazer perguntas encadeadas, como "e ele paga o quê?"). A independência da tradução, que sustenta o cache, foi mantida.*
