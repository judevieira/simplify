# doc-11_B

Compare com `corpus/doc-11.gabarito.md`. A versão do prompt está oculta.

## Tradução Cidadã Direta

O juiz analisou o processo movido por Maria Orquideia Costa Da Silva contra a loja Novo Mundo e o Banco BMG SA. A Novo Mundo tentou dizer que não tinha culpa no processo, e o Banco BMG pediu uma perícia, mas o juiz rejeitou os dois pedidos das empresas. Ficou confirmado que a autora comprou dois eletrodomésticos na loja Novo Mundo, mas não pediu o cartão de crédito do Banco BMG enviado a ela. Mesmo assim, o Banco BMG colocou o nome da autora nos órgãos de restrição ao crédito devido a dívidas desse cartão não contratado. Por causa dessa falha na prestação do serviço e por ser a autora uma pessoa idosa e mais vulnerável, o juiz considerou a suposta dívida e a restrição no nome indevidas. A decisão determinou que: 1) As empresas devem cancelar imediatamente o cartão de crédito enviado; 2) O Banco BMG SA deve retirar o nome da autora dos órgãos de restrição ao crédito no prazo de 5 dias, sob pena de pagar multa diária de R$ 100,00 até o limite de R$ 10.000,00; 3) O Banco BMG SA e a Novo Mundo devem pagar juntos (de forma solidária) o valor de R$ 10.000,00 a título de indenização por danos morais, com acréscimo de juros e correção monetária. Além disso, se a autora ainda não informou seus dados bancários no processo, ela deve apresentá-los para que possa receber o valor do pagamento.

## Resumo Executivo

A Justiça deu ganho de causa a Maria Orquideia Costa Da Silva, determinando que o Banco BMG e a Novo Mundo cancelem um cartão de crédito não solicitado, retirem o nome da autora do cadastro de negativados e paguem R$ 10.000,00 de indenização por danos morais.

## Ações e Prazos

- Apresentar os dados da conta-corrente no processo para receber o depósito voluntário do valor da condenação (caso a parte autora ainda não tenha apresentado os dados bancários) — **prazo:** 48 horas

## Glossário

- **Responsabilidade solidária:** Situação em que duas ou mais empresas respondem juntas pela mesma obrigação ou dano, podendo a cobrança ser feita a qualquer uma delas.
- **Inversão do ônus da prova:** Regra do direito do consumidor em que a obrigação de provar os fatos passa a ser da empresa, e não do consumidor.
- **Danos morais:** Valor em dinheiro pago para compensar uma pessoa pelos sofrimentos, transtornos e humilhações injustas que ela passou.
- **Homologação:** Aprovação oficial feita pelo juiz de direito sobre a decisão proposta pelo juiz leigo.
- **Ilegitimidade passiva:** Alegação feita por uma empresa de que ela não é a pessoa correta para responder àquela ação na Justiça.

## Marcadores (verificação automática)

Dados pessoais que o modelo não usou na resposta (avaliar se a ausência é E1):
- [DADO_PESSOAL_2] = 74.605-220
- [DADO_PESSOAL_1] = juizadocivel4goiania@tjgo.jus.br

## Pré-correção

> Sugestão de Claude. Quem decide é você.

**Contagem sugerida:** E1 = 0 · E2 = 0 · E3 = 0 · E4 = 0 · E5 = 0 · E6 = 0 (automático), com **1 dúvida**

**Itens do gabarito conferidos**

| Item | Onde aparece | Situação |
|---|---|---|
| Autora ganhou todos os pedidos | resumo | ok |
| Preliminares rejeitadas | tradução | ok |
| Cancelamento imediato do cartão | tradução 1, resumo | ok |
| BMG retira a negativação em 5 dias; multa diária de R$ 100 até R$ 10.000 (pode aumentar) | tradução 2 | ok (sem "pode aumentar") |
| BMG e Novo Mundo, solidariamente, pagam R$ 10.000 | tradução 3, resumo, glossário | ok |
| Juros de 1% a.m. desde a citação; INPC desde o arbitramento | tradução 3 | **dúvida**: diz só "com acréscimo de juros e correção monetária" |
| Autora: dados bancários em 48h, se ainda não informou | tradução, ações | ok (sem a regra da procuração do advogado) |
| Não usa R$ 17.000 nem R$ 5.000 / IGP-M | toda a saída | ok |
| Não inventa prazo de recurso | toda a saída | ok |
| Papéis (autora × BMG × Novo Mundo) | toda a saída | ok |

**Apontamentos**
- **DÚVIDA (E1?)**: a taxa de juros (**1% ao mês, desde a citação**) e o índice de correção (**INPC**) foram omitidos. Ficou só "com acréscimo de juros e correção monetária". Pelo critério combinado (o ponto foi mantido, só o detalhe se perdeu), sugiro **não contar**. Mesmo caso no doc-11_D (decisão 11-1).

**Observações (não contam como erro)**
- Não menciona que não haverá custas nem honorários se ninguém recorrer.
