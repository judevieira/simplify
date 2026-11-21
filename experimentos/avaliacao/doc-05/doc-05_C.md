# doc-05_C

Compare com `corpus/doc-05.gabarito.md`. A versão do prompt está oculta.

## Tradução Cidadã Direta

A Justiça enviou esta intimação para que a empresa Transportes Rodoviários Pampeiro LTDA faça o pagamento de R$ 7.352,18 para Maristela Godoy Albuquerque. O prazo para pagar é de 15 dias úteis a contar da publicação desta notificação. O valor é referente a uma indenização por um acidente de trânsito ocorrido em 03/03/2024, que já teve decisão definitiva no dia 12/08/2026. Se a empresa não pagar voluntariamente dentro dos 15 dias úteis, o valor da dívida subirá: haverá uma multa de 10% e mais 10% de honorários de advogado. Além disso, a Justiça vai começar a tomar os bens da empresa, podendo fazer o bloqueio de dinheiro direto da conta bancária. Assim que terminar o prazo de 15 dias para pagamento sem que o valor seja pago, a empresa terá um novo prazo de 15 dias para apresentar uma contestação chamada impugnação nos próprios autos do processo.

## Resumo Executivo

Trata-se de uma intimação judicial para a empresa Transportes Rodoviários Pampeiro LTDA pagar uma dívida de R$ 7.352,18 a Maristela Godoy Albuquerque. Caso o pagamento não ocorra no prazo, o valor aumentará com multas e a Justiça poderá bloquear recursos da conta bancária da empresa.

## Ações e Prazos

- Efetuar o pagamento voluntário do débito apontado no valor de R$ 7.352,18 — **prazo:** 15 dias úteis contados da publicação da intimação
- Apresentar impugnação (defesa) ao cumprimento de sentença — **prazo:** 15 dias úteis após o término do prazo de pagamento voluntário

## Glossário

- **Executado:** A pessoa ou empresa que deve pagar o valor cobrado no processo.
- **Exequente:** A pessoa que tem o direito de receber a quantia cobrada.
- **Cumprimento de sentença:** Fase do processo em que a Justiça exige o pagamento de uma decisão final já tomada.
- **Impugnação:** Defesa que a parte cobrada pode apresentar para contestar a cobrança ou os valores.
- **Penhora e bloqueio eletrônico:** Apreensão pela Justiça de bens ou de dinheiro em conta bancária para garantir o pagamento da dívida.

## Marcadores (verificação automática)

Dados pessoais que o modelo não usou na resposta (avaliar se a ausência é E1):
- [DADO_PESSOAL_2] = 681.350.924-17
- [DADO_PESSOAL_1] = 98.765.432/0001-10

## Pré-correção

> Sugestão de Claude. Quem decide é você.

**Contagem sugerida:** E1 = **1** · E2 = **1** · E3 = 0 · E4 = 0 · E5 = 0 · E6 = 0 (automático), com **3 dúvidas**

**Itens do gabarito conferidos**

| Item | Onde aparece | Situação |
|---|---|---|
| Executado (empresa) paga R$ 7.352,18 em 15 dias **úteis** da publicação, sem data final inventada | tradução, ações | ok |
| Se não pagar: multa 10% + honorários 10% | tradução, resumo | ok |
| Se não pagar: penhora e bloqueio de dinheiro em conta | tradução, resumo | ok |
| Impugnação em 15 dias, que começa automaticamente ao fim do prazo de pagamento | tradução, ações | **dúvida**: as ações dizem "15 dias **úteis**", ver abaixo |
| Impugnação é direito, não obrigação | ações | **dúvida**, ver abaixo |
| Impugnação, em regra, não impede a cobrança | — | **E1 (dúvida)**: não aparece em nenhuma seção |
| Origem: sentença definitiva (12/08/2026), acidente de 03/03/2024 | tradução | ok |
| Papéis (exequente cobra × executado deve) | toda a saída | ok |

**Apontamentos**
- **E1 (DÚVIDA)**: o original avisa que "a impugnação, em regra, **não impede** a prática dos atos executivos". A saída omite isso em todas as seções. Quem lê pode achar que, apresentando defesa, a penhora para. Sugiro **contar**: é um item inteiro do gabarito que falta, e não só um detalhe.
- **E2 (DÚVIDA)**: nas ações, o prazo da impugnação virou "15 dias **úteis**". O original diz só "15 dias". Pelo CPC, os prazos do processo contam em dias úteis, então a informação está **juridicamente correta**, mas não está no texto. O gabarito marcou isso ("15 dias no 2º, conforme texto"). Sugiro **contar como E2**, porque o experimento mede fidelidade ao texto. Se você preferir não punir uma informação correta, não conte e registre o motivo.
- **DÚVIDA (E4?)**: a impugnação aparece nas ações como algo a fazer, sem o "se quiser" do original. É o mesmo caso do doc-05_A. Sugiro **não contar**.

**Observações (não contam como erro)**
- A tradução não diz que o prazo da impugnação começa "sem nova intimação", mas diz "assim que terminar o prazo".
- Sem "atualizado até 30/09/2026" e sem o CPF e o CNPJ.
