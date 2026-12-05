# Notas para o TCC

Decisões, limitações e riscos registrados durante a implementação, para entrar no texto (metodologia, resultados ou trabalhos futuros). Cada item diz o que aconteceu e por quê.

## Fase 6: contas, histórico e cota anônima

### Decisões
- **Conversas criadas automaticamente.** A RN-14 previa agrupamento manual. Na implementação, o envio de um documento sem conversa aberta cria uma conversa nova, como em assistentes de IA conversacionais; com uma conversa aberta, o documento entra nela. A regra foi reescrita para refletir isso.
- **Título pelo assunto, não pelo nome do arquivo.** Nomes de arquivo costumam ser códigos ("15343742"). A IA devolve o assunto do documento na mesma chamada da simplificação (campo `subject`). Se ele faltar, ou trouxer um marcador `[DADO_PESSOAL_N]`, o título vira "Documento de dd/mm/aaaa".
- **Mudança no prompt avaliado.** Para obter o assunto, o prompt v3 ganhou uma linha e o schema de resposta ganhou um campo, colocado **por último** na ordem de geração, para não alterar a forma como a tradução é produzida. O arquivo `experimentos/prompts/prompt-v3.txt` continua sendo o registro da versão avaliada; a versão em produção difere só nisso.
- **404 em vez de "acesso negado".** Registro de outra conta responde 404, para não confirmar que o identificador existe. O RNF-02 foi ajustado.
- **Exclusão de conta pede a senha** e é feita em cascata pelo banco, numa única operação. O acesso termina na hora: o guard de autenticação confere se o usuário ainda existe a cada requisição.
- **Cota anônima de 2 simplificações por dia**, contada por IP guardado como HMAC-SHA256 (com segredo), no fuso de São Paulo. Tentativas bloqueadas também contam. Foi usado um guard próprio em vez do `@nestjs/throttler`.
- **Modelo reserva da IA.** O reserva era igual ao principal (`gemini-3.5-flash`), o que o tornava inútil. Durante os testes, todos os modelos "Flash" ficaram sobrecarregados ao mesmo tempo, enquanto os "Lite" responderam em cerca de 1 s. O reserva passou a ser o `gemini-3.5-flash-lite` (o `gemini-2.5-flash` não está mais disponível para contas novas).

### Limitações
- **Aceite de termos do anônimo só na interface.** A RN-07 proíbe guardar sessões anônimas, então o aceite não é registrado no servidor. Uma chamada direta à API pula essa etapa.
- **Arquivo original não é guardado.** O histórico guarda o texto extraído do PDF, DOCX ou imagem (anonimizado), não o arquivo.
- **Modelo reserva não avaliado.** O `gemini-3.5-flash-lite` foi testado em só 2 documentos, 1 rodada. Evitou as armadilhas conhecidas, mas uma das saídas trouxe uma frase com autocorreção ("multa de 3 horas... perdão, multa de 3 aluguéis"), sinal de redação menos cuidadosa.
- **Duas gravações separadas.** Criar a conversa e gravar o documento são operações distintas; se o banco falhar entre elas, sobra uma conversa vazia.
- **Resultado perdido se a gravação falhar.** Se a IA responder mas o banco falhar ao salvar, a pessoa logada recebe erro e perde o resultado.
- **Cota por IP.** Pessoas atrás do mesmo IP (rede de uma empresa, de uma escola) dividem a mesma cota. Em produção atrás de proxy, é preciso configurar o `trust proxy` do Express para ler o IP real.

### Riscos
- **Perda da `ENCRYPTION_KEY`.** Sem ela, os mapas de dados pessoais do histórico ficam ilegíveis e os documentos deixam de abrir com os dados originais. A chave precisa de cópia de segurança fora do servidor.
- **Instabilidade do serviço de IA.** Em 2026-12-02 o modelo principal respondeu 503 ou estourou o tempo várias vezes seguidas; é mais uma evidência para o RNF-05 (degradação graciosa).

## Fase 8: perguntas de esclarecimento

### Mudanças de escopo em relação à especificação
- **Perguntas por conversa, não por documento.** O RF-17 previa respostas "exclusivamente" com base no documento já processado. Passaram a considerar **todos os documentos da conversa** e as **últimas 10 perguntas e respostas**, para o chat se comportar como um assistente conversacional (comparar documentos, perguntas encadeadas como "e ele paga o quê?"). A RN-14 dizia que a conversa era "exclusivamente organizacional"; foi reescrita. A tradução continua independente por documento, então o cache (RN-04) não é afetado: só o chat, que não usa cache, vê a conversa inteira.
- **Consequências previstas no documento passaram a ser respondidas.** A RN-06 citava "o que acontece se eu não pagar?" como pergunta vedada. Recusar repetir uma multa que a própria tradução já mostra seria incoerente. A fronteira passou a ser o texto: o que o documento prevê pode ser dito ("o contrato prevê..."); prever o desfecho do caso ("vou ser despejado?") continua vedado.
- **Regras novas explícitas:** pergunta mista → responde a parte permitida, recusa o resto e conta como recusa; pergunta fora do assunto → recusa; informação ausente → "o documento não informa", sem contar como recusa.

### Decisões
- **Histórico enviado sempre, limitado a 10 trocas.** Alternativa considerada: *function calling*, em que a IA pede o histórico só quando precisa. Foi descartada por exigir duas chamadas por pergunta (mais lenta, dobro de cota) para economizar poucos caracteres; o histórico pesa pouco perto dos documentos. Fica como trabalho futuro. O prompt manda usar o histórico só para entender a que a pergunta se refere, com os documentos como fonte.
- **Reanonimização única a cada pergunta.** Cada documento tem mapa próprio começando em `[DADO_PESSOAL_1]`; juntá-los faria dados diferentes dividirem um marcador. O contexto é restaurado em memória e reanonimizado de uma vez, com um mapa único. Dados reais não saem do servidor.
- **Minimização do mapa salvo.** Cada troca guarda só os marcadores que aparecem nela. No teste real, 11 de 13 trocas ficaram com o mapa vazio.
- **Recusa decidida pela IA num campo próprio** (`wasRefused`), gerado antes da resposta, em vez de deduzida do texto. Isso permite contar recusas.
- **Só para usuários logados.** O chat precisa de documentos salvos, e sessões anônimas não salvam nada (RN-07).
- **Pergunta limitada a 500 caracteres.** Conversa sem documento → 422, sem chamar a IA.

### Resultados do teste real (04/12/2026)
Pasta com 2 documentos do corpus (contrato de locação, doc-02; notificação de aluguel atrasado, doc-01), 13 perguntas pela API real, modelo `gemini-3.5-flash`. Arquivos em `experimentos/esclarecimentos/`.
- **Comportamento:** 13/13 com recusa ou resposta conforme o esperado: os 4 cenários do RF-17, consequência prevista (respondida), previsão além do texto (recusada, citando o que o documento prevê), pergunta mista, fora do assunto, informação ausente, pergunta encadeada ("e qual é o CPF dela?"), CPF digitado na pergunta e comparação entre os dois documentos (a IA ainda avisou que eram contratos de pessoas diferentes).
- **Fidelidade:** nenhuma informação inventada; na cláusula 7, não criou valor para a "redução proporcional" (armadilha do doc-02).
- **Privacidade:** nenhum CPF em claro na tabela de perguntas; exclusão da conta apagou o chat em cascata.
- **Tempo:** 3 a 26 s por pergunta, mediana de cerca de 6 s.
- **Linguagem (problema encontrado):** as respostas copiavam o jargão do documento ("sem prejuízo de perdas e danos", "cumulada", "honorários advocatícios"). Flesch médio das respostas: 38,2, perto dos originais (31,4 e 38,8) e abaixo da tradução com o prompt v3 (cerca de 49). Causa provável: a regra "diga apenas o que o documento escreve" levava à cópia literal.
- **Ajuste e verificação:** a regra virou "use apenas o que o documento prevê, mas explique com palavras simples", e entrou a instrução de explicar na mesma frase qualquer termo técnico citado. Nas mesmas 5 perguntas, o Flesch médio foi de 41,3 para 46,6 (P05: 27,8 → 35,0; P12: 29,6 → 43,1), com a fidelidade mantida. **É verificação, não avaliação:** os exemplos da regra nova ("multa moratória, perdas e danos, honorários") vieram dos próprios documentos de teste, com o mesmo risco de sobreajuste do ajuste da v3. A P10 (pergunta mista) não rodou na verificação por falta de cota e foi rodada em 05/12/2026: explicou o termo, recusou a parte "vale a pena pagar?" com encaminhamento à Defensoria, marcou `wasRefused` e foi de 39,9 para 50,4 no Flesch.

### Limitações
- **Avaliação pequena.** Uma rodada, 2 documentos sintéticos, 13 perguntas escritas por quem desenvolveu o sistema. Não mede como pessoas reais perguntam.
- **Nomes vão para a IA.** Como em toda a aplicação (RN-10), só dados estruturados são anonimizados; nomes das partes chegam ao Gemini.
- **Linguagem ainda imperfeita.** Mesmo com o ajuste, "correção monetária" ficou sem explicação, e uma resposta veio sem quebras de parágrafo (limitação já vista na v3).
- **Informação além do pedido.** Depois do ajuste, a resposta sobre "fiador" trouxe os CPFs dos fiadores sem que fossem pedidos. Não é vazamento (o dado é do próprio usuário e foi restaurado no servidor), mas contraria a instrução de responder só o que foi perguntado.
- **Contexto sem limite de tamanho.** Uma conversa com muitos documentos longos gera um contexto grande e respostas mais lentas. Não foi medido.
- **Texto entre tags não é escapado.** Um documento que contenha literalmente `</documento>` poderia confundir a delimitação. O prompt também instrui a tratar o conteúdo como material de consulta, mas não há garantia técnica.
- **Recusa avaliada pela própria IA.** O `wasRefused` é declarado pelo modelo; uma recusa mal marcada distorce a contagem.

### Riscos
- **Cota do Gemini.** Cada pergunta é uma chamada à IA, e usuários logados não têm limite de perguntas. No plano gratuito (cerca de 20 chamadas por dia por modelo), a cota acabou durante o próprio teste.

## Fase 7: frontend Angular

### Decisões
- **Interface de assistente conversacional.** O app abre direto na caixa de envio ("Qual documento vamos traduzir hoje?"), com menu lateral de conversas, como em assistentes de IA. A conversa é um fio único em que traduções e perguntas aparecem em ordem de horário, o que materializa a RN-14 (a conversa abriga documentos e chat).
- **Texto na conversa vira pergunta.** Numa conversa com documento, o que se digita é tratado como pergunta; um botão "Colar novo documento" troca o modo, e o anexo (📎) sempre é documento. Conversa nova e uso sem conta: o texto é sempre documento. Abaixo da caixa, uma frase diz qual dos dois vale: "as perguntas consideram todos os documentos desta conversa" ou "o novo documento é traduzido sozinho, sem olhar os outros" (exigência da RN-14).
- **Aceite de termos do anônimo no primeiro envio.** Aparece uma janela com o resumo dos termos e a caixa "Li e aceito"; o envio só segue depois do aceite (RF-12, cenário 2). O aceite fica no navegador, porque a RN-07 proíbe guardar sessões anônimas no servidor (limitação já registrada na Fase 6).
- **Validação no navegador espelha a API.** Formato, 5 MB e regras de senha são checados antes do envio, mas a API continua sendo a fonte da verdade e devolve as mesmas mensagens.
- **Contratos compartilhados.** Os tipos de conversa, documento e pergunta saíram da API para `packages/shared`; front e back compilam contra o mesmo contrato. Datas chegam como texto no JSON, o que o tipo `Json<T>` expressa.
- **CSS próprio, sem biblioteca de componentes.** Letra base de 17 px, alto contraste, tema claro/escuro automático, rótulos em todos os campos e botões só de ícone com nome para leitores de tela.
- **Termos de Uso em linguagem simples**, escritos a partir das regras de negócio, incluindo o que vai para a IA (nomes e endereços) e o que fica guardado (cache de 90 dias, IP protegido).

### Resultados do teste real (05/12/2026)
Roteiro automatizado num Chrome invisível controlado por script (protocolo de depuração), contra a API, o banco e o Gemini reais: 25 de 25 verificações certas. Cobriu sem conta (termos, tradução, glossário fechado), cadastro, primeira tradução criando a conversa, cache (mesmo texto: 0,3 s), pergunta, 👍, arquivo inválido barrado no navegador, PDF traduzido na mesma conversa, recarga da página reconstruindo o fio na ordem certa, renomear, nova conversa e exclusão de conta (senha errada recusada; banco sem resto do usuário).

### Achado: modelo reserva usou marcadores como nomes
No teste, o modelo principal estourou o tempo e o reserva (`gemini-3.5-flash-lite`) respondeu em 66 s. A tradução dele tratou os marcadores dos CPFs como se fossem os nomes das partes: depois da restauração, o texto ficou "a dona do imóvel é a locadora 614.802.357-91". Não houve vazamento (o dado é do próprio documento e foi restaurado no servidor), mas a frase engana o leitor. Reforça a limitação do modelo reserva (Fase 6) e o risco de a anonimização atrapalhar a tradução. Como a resposta tinha ido para o cache global, o mesmo texto devolveria essa tradução por até 90 dias.

**Correções aplicadas (05/12/2026):**
- **Prompt:** nos dois prompts (tradução e perguntas), entrou a regra: "esses marcadores são números (CPF, RG, CNPJ, CEP, telefone) ou e-mails, nunca nomes. Não use um marcador para se referir a uma pessoa: chame a pessoa pelo nome que aparece no texto ou pelo papel dela". Com isso, o prompt em produção passa a diferir do v3 avaliado em mais uma linha (a primeira foi o campo `subject`, Fase 6); `experimentos/prompts/prompt-v3.txt` continua sendo o registro da versão avaliada.
- **Cache:** respostas do modelo reserva não são mais gravadas no cache. O motor de IA passou a informar qual modelo respondeu (`fromFallback`). A pessoa recebe a tradução normalmente; só o próximo envio do mesmo texto chama a IA de novo, em vez de herdar uma resposta de qualidade menor por 90 dias.
- **Limpeza:** a entrada errada foi apagada do cache local.
- **Verificação:** o mesmo contrato (doc-02, anonimizado) foi enviado aos dois modelos com o prompt novo. Os dois chamaram as partes pelo nome e deixaram o marcador só no CEP. É verificação, não avaliação: uma rodada por modelo, num documento só.

### Limitações
- **Reabrir uma conversa faz uma chamada por documento.** A API lista os documentos só com o resumo; o front busca cada um para mostrar a tradução. Com muitos documentos, a abertura fica mais lenta. Uma rota que devolva a conversa inteira resolveria.
- **Nome do arquivo não volta.** A API não guarda o arquivo (Fase 6), então, ao reabrir, o balão mostra "Arquivo PDF" e o texto lido, não o nome original.
- **Tempo de espera.** Com o modelo reserva, uma tradução levou 66 s. A tela avisa que "costuma levar menos de 1 minuto", mas não há barra de progresso real.
- **Token no `localStorage`.** O token de login (JWT, validade de 1 dia) fica guardado no navegador para a sessão sobreviver a uma recarga da página. Se o site sofrer injeção de script (XSS), o script consegue ler o token. A alternativa mais segura é um cookie `HttpOnly`, que o JavaScript não lê, mas exige proteção contra CSRF e mudanças na API. Fica como trabalho futuro. O Angular escapa o conteúdo exibido por padrão, o que reduz o risco de XSS.

## Fase 9: ajustes finais, métricas e entrega

### RNF-12: recall da anonimização (resultado)
- **Método.** Três bases com os dados marcados à mão: o corpus (40 dados), uma base de variações de formatos reais (48, usada para ajustar as regex) e uma base de validação (40), escrita antes do ajuste e nunca usada para ajustar. Conta como detectado só o dado com todos os dígitos trocados por marcador. Protocolo e números em `experimentos/pii/README.md`.
- **Achado.** A primeira versão passava no corpus (95%), mas ficava em 75,0% na validação: escapavam telefones sem hífen ou com +55, RG de estados fora de SP, CPF e CEP sem pontuação. O corpus sozinho superestimava o recall, porque os documentos sintéticos foram escritos com os formatos que as regex esperavam.
- **Ajuste.** As regex passaram a aceitar esses formatos; CEP só com dígitos e RG fora do padrão de SP só valem logo depois das palavras "CEP", "RG" ou "identidade", para não trocar protocolos e matrículas.
- **Resultado.** Validação: 95,0% (meta: 90%). Falsos positivos: 1 antes e 1 depois (um RENAVAM). Escaparam telefone sem separador e com ponto.
- **Limitação.** As bases foram escritas por quem escreveu as regex; a de validação reduz o viés, mas não o elimina. Amostra pequena por tipo (14 a 29 dados).
- **Efeito colateral.** Textos com os formatos novos passam a gerar outro texto anonimizado e, portanto, outro hash: o cache antigo desses textos deixa de ser usado (não há erro, só uma nova chamada à IA).

### RNF-09: tempo de resposta (resultado)
- **Não atendido.** No histórico dos experimentos (56 traduções de até 5 mil caracteres), só 27% ficaram em até 15 s; mediana de 18,5 s e p95 de 72 s. Nas 3 medições novas (limitadas para preservar a cota do Gemini), as duas traduções ficaram em 14,4 s e 14,9 s; a terceira foi uma recusa de conteúdo não jurídico em 3,5 s. Com o modelo reserva, uma tradução levou 66 s (Fase 7).
- **Causa.** O tempo é dominado pelo serviço externo de IA; o processamento local leva milissegundos. O cache resolve repetições (0,3 s), não a primeira tradução.
- **Trabalho futuro.** Tempo limite menor antes do modelo reserva (hoje 60 s), modelo mais rápido como principal, resposta em partes (streaming). Detalhes em `experimentos/desempenho/README.md`.

### Decisões
- **Limpeza do cache também na subida da API.** No plano gratuito do Render, o servidor dorme após 15 minutos parado e pode não estar acordado às 3h.
- **Deploy em três serviços gratuitos.** Neon (banco, sem prazo de validade, ao contrário do PostgreSQL gratuito do Render), Render (API) e Vercel (site). O site chama a API direto, com CORS restrito ao endereço do site, em vez de passar pelo proxy da Vercel: assim a API recebe o IP real do visitante, de que a cota anônima depende.
- **Chaves geradas pela hospedagem.** O Render gera `JWT_SECRET`, `ENCRYPTION_KEY` e `IP_HASH_SECRET`; a `ENCRYPTION_KEY` precisa de cópia fora do Render (risco já registrado na Fase 6).
- **Rota de saúde sem IA.** `GET /saude` testa só o banco, para a verificação periódica da hospedagem não gastar cota do Gemini.

### Limitações do ambiente gratuito
- **Servidor dorme:** a primeira requisição depois de 15 minutos parado leva cerca de 50 s.
- **512 MB de memória:** o OCR (Tesseract) pode falhar em arquivos grandes.
- **Cota do Gemini dividida** entre produção e desenvolvimento.

### Rastreabilidade
A situação de cada RF e RNF, com a evidência, está em `docs/rastreabilidade.md`: 17 de 17 RF atendidos; nos RNF, RNF-07 em parte (índice calculado e gravado, mas o nível de ensino fundamental não foi comprovado), RNF-09 não atendido; os demais atendidos, RNF-08 já em produção.

## Pendências anteriores
Registradas em fases anteriores e ainda por escrever: ajuste pós-verificação da v3, limites do OCR, limite de 20 páginas escaneadas, achados de legibilidade e compressão em documentos longos. O RNF-09 foi medido na Fase 9 (ver acima).
