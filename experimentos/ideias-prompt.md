# Ideias para melhorar o prompt

Anotadas durante a avaliação. **Não alteram os prompts v1 e v2**, que ficam congelados como foram medidos.
Decidir depois de abrir a chave: trabalhos futuros ou uma v3 testada em documentos novos.

| Saída | O que aconteceu | Ideia |
|---|---|---|
| doc-01_F | "Fiador solidário / principal pagador" virou só "também se responsabilizou". Sumiu a ideia de que o fiador pode ser cobrado diretamente, como se fosse o devedor. Não foi contado como erro. | Pedir que garantias (fiança solidária, principal pagador, renúncia ao benefício de ordem) sejam explicadas pelo efeito prático: "pode ser cobrado diretamente, sem cobrar o inquilino antes". |
| doc-02_D | A multa "reduzida proporcionalmente ao período já cumprido" virou "proporcional ao tempo já cumprido", invertendo o sentido. Contado como E1. | Pedir que a direção dos valores fique explícita ("quanto mais tempo morou, menor a multa") e que não se percam palavras como "reduzida", "até", "no mínimo". |
| doc-02 (A, B, D, E, F) | O resumo não menciona a multa de saída antecipada. Não é erro, porque está na tradução. | Pedir que o resumo cite sempre prazo, valor e multa/penalidade, quando existirem. |
| doc-02_E | O resumo usou "vincendo", um termo técnico que nem estava no original, e deixou o texto mais confuso. | Proibir termos técnicos que não estão no original. Se um termo do original for mantido, ele deve ir para o glossário. |
| várias (a maioria das saídas, nas duas versões) | A tradução veio como um bloco único, separado só por pontos, sem parágrafos. Verificado: a quebra vem da resposta do modelo, não da conversão para `.md`. | Exigir parágrafos curtos, um assunto por parágrafo (ex.: "separe cada cláusula ou tema em um parágrafo"), e conferir na interface se as quebras de linha são exibidas. |
| doc-03 (D, E) | "7 dias após assinar ou receber o dinheiro" perdeu "o que ocorrer por último" e ficou mal escrito. | Pedir que regras de contagem de prazo ("o que ocorrer por último", "dias úteis", "a contar de") sejam mantidas ao pé da letra. |
| doc-05 (C, D), doc-06_F | O modelo acrescentou informações corretas, mas que não estavam no texto ("15 dias úteis", "a causa vale até 20 salários"). Contado como E2. | Reforçar: não completar com conhecimento jurídico próprio; se algo não está no texto, não dizer. |
| doc-06_F | "Poderá dar vitória automática": só não contou como erro por causa do "poderá". | Proibir afirmar ou sugerir o resultado do processo ("vai ganhar/perder"); descrever só a consequência prevista no texto. |
| doc-08_E | O seguro-desemprego apareceu como garantido, sem a condição "se preencher os requisitos". | Pedir que condições ("se", "caso", "desde que") nunca sejam removidas de direitos e obrigações. |
| doc-09, doc-11 (B, D) | Em textos longos, obrigações e penalidades secundárias somem; em sentenças, a taxa de juros e o índice também. | Pedir uma lista final de todas as obrigações e penalidades, e manter sempre os números (percentuais, índices, datas de início). |
