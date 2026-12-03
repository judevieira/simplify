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

## Pendências anteriores
Registradas em fases anteriores e ainda por escrever: ajuste pós-verificação da v3, limites do OCR, limite de 20 páginas escaneadas, achados de legibilidade, compressão em documentos longos e o RNF-09 (um contrato de 2,9 mil caracteres levou 16 s, acima da meta de 15 s).
