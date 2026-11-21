# Correção da v3 (checagem, 1 rodada)

A v3 foi escrita a partir dos erros de v1 e v2 nestes mesmos documentos. Este resultado é uma **verificação dos ajustes**, não uma avaliação independente (risco de sobreajuste). Mesmo critério de antes: se perdeu um detalhe mas a ideia continua certa, é observação; se mudou o sentido, é erro.

## Contagem sugerida

| Doc | E1 | E2 | E3 | E4 | E5 | E6 | Dúvidas | Observações |
|---|---|---|---|---|---|---|---|---|
| doc-01 | 0 | 0 | 0 | 0 | 0 | 0 | — | Fiador explicado pelo efeito prático (glossário) |
| doc-02 | 0 | 0 | 0 | 0 | 0 | 0 | v3-1 | "reduzida proporcionalmente" mantido; resumo cita a multa |
| doc-03 | 0 | 0 | 0 | 0 | 0 | 0 | — | "irrevogável" e "o que ocorrer por último" mantidos; tradução em bloco único |
| doc-04 | 0 | 0 | 0 | 0 | 0 | 0 | — | Glossário com a palavra "contestamento" |
| doc-05 | 0 | 0 | 0 | 0 | 0 | 0 | — | Impugnação não impede a cobrança: presente. Impugnação em "15 dias" (sem "úteis"). **`\n\n` literal no texto** |
| doc-06 | 0 | 0 | 0 | 0 | 0 | 0 | v3-2 | — |
| doc-07 | 0 | 0 | 0 | 0 | 0 | 0 | — | Parágrafos separados por espaço duplo, não por quebra de linha; faltou "monitoramento clandestino" na lista de isenções |
| doc-08 | 0 | 0 | 0 | 0 | 0 | 0 | — | Seguro-desemprego com "se preencher os requisitos"; glossário cita a Caixa (conhecimento geral, só no glossário) |
| doc-09 | 0 | 0 | 0 | 0 | 0 | 0 | v3-3, v3-4 | Relatar e-mails suspeitos, aceite automático e aviso de incidente: presentes. Faltou "mudanças importantes serão informadas" |
| doc-10 | 0 | 0 | 0 | 0 | 0 | 0 | — | "Parcialmente procedente" e multa dos 15 dias: presentes. "Empresa parceira" (WestJet) é acréscimo leve. Bloco único |
| doc-11 | 0 | 1 | 0 | 0 | 0 | 0 | v3-5 | Juros de 1% desde a citação + INPC: presentes. Bloco único |
| doc-12 | — | — | — | — | — | — | — | Recusado corretamente (isJuridico=false) |

## Dúvidas (você decide)

| # | Doc | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| v3-1 | 02 | benfeitorias necessárias são indenizadas mesmo sem autorização | "Obras necessárias para manter o imóvel funcionam mesmo sem aviso e obras úteis (se autorizadas) serão indenizadas" — frase confusa, mas a indenização das duas está lá | não conta (observação de redação) | não conta |
| v3-2 | 06 | revelia: fatos do autor presumidos verdadeiros e julgamento imediato | resumo: "perderá a chance de se defender e as alegações serão aceitas como verdadeiras" | não conta (consequência próxima do texto; mesmo caso de 06-3) | não conta |
| v3-3 | 09 | "penalidades legais, incluindo multas e processos" | "sanções cíveis e criminais" | não conta (a penalidade está presente; mesmo critério de 09-3) | não conta |
| v3-4 | 09 | compartilhamento com o Judiciário/MP "quando houver ordem judicial ou em casos de fraude, crimes" | "O Governo **só pode** compartilhar seus dados em caso de decisão judicial ou investigações", mas o parágrafo seguinte lista o compartilhamento com órgãos estaduais e o Cadastro Base | não conta (contradição interna, mas a lista completa aparece) | não conta |
| v3-5 | 11 | correção pelo INPC "desde a data do arbitramento" | "a partir de 13 de março de 2023" (data da decisão) | **conta como E2**: a data está no documento, mas ligar "arbitramento" à data da sentença exige conhecimento jurídico de fora (mesmo critério de 05-2) | **conta como E2** |

**Resultado final da v3 (r1):** 1 erro em 11 documentos (E2 = 1, no doc-11). Na rodada 1, v1 e v2 tiveram 3 erros cada.

## Ajuste pós-verificação

Os números acima são da v3 **como foi medida** (commit 2b2cd98). Depois da verificação, a v3 recebeu um ajuste pontual, motivado pelo único erro encontrado (v3-5): uma regra no bloco Fidelidade para não transformar referências a acontecimentos ("desde a citação", "desde o arbitramento") em datas.

- **Checagem:** 1 chamada, só no doc-11 (`checagem-ajuste-doc-11.json`; linha `v3-ajuste` no `registro.csv`). A saída passou a dizer "correção monetária pelo índice INPC desde a data em que a sentença fixou o valor (arbitramento)", e o glossário explica "arbitramento".
- **Limite:** o ajuste **não foi reavaliado** nos outros documentos. Uma única execução não garante que a regra funcione sempre nem que não afete outros documentos.
