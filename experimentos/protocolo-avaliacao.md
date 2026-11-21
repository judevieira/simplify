# Protocolo de avaliação das saídas

Define como as 66 saídas jurídicas (11 documentos × 2 versões × 3 repetições) são comparadas com o gabarito. Os tipos de erro estão em `erros.md`. O doc-12 (não jurídico) fica de fora: ele só é avaliado pelo E7, já calculado no `registro.csv`.

## Avaliação às cegas

- `npm run avaliacao:preparar` (em `apps/api`) sorteia as 6 saídas de cada documento e as renomeia como `doc-XX_A` a `doc-XX_F`, sem indicar versão nem repetição.
- O sorteio é feito **dentro de cada documento**, para que as 6 saídas sejam corrigidas em sequência, com o mesmo gabarito e o mesmo critério.
- A correspondência fica em `avaliacao/chave-NAO-ABRIR.json` e só é usada depois que **todas** as saídas tiverem sido avaliadas.

## Quem avalia (avaliação assistida, decisão humana)

1. Claude lê cada saída e escreve uma **pré-correção** na seção "Pré-correção" do arquivo: uma conferência de todos os itens do gabarito, os trechos suspeitos, o tipo de erro proposto e as dúvidas. Claude não abre a chave.
2. A pessoa que avalia decide **todas as dúvidas**, que ficam reunidas em `avaliacao/decisoes-pendentes.md`: conta, não conta ou reclassifica.
3. Também confere **integralmente** (saída, gabarito e pré-correção) uma parte das saídas, como auditoria da pré-correção:
   - docs 01, 02 e 03: as 6 saídas de cada um (conferência completa);
   - docs 04 a 11: 1 saída por documento, sorteada.

   Para cada saída conferida, registra se concordou com a contagem sugerida. A **taxa de concordância** é relatada no trabalho como medida de confiabilidade da pré-correção.
4. A contagem final é registrada em `avaliacao/avaliacao.csv`.

O procedimento foi ajustado depois dos docs 01 e 02: a conferência completa das 66 saídas se mostrou inviável no tempo do trabalho, e nesses dois documentos a concordância com a pré-correção foi de 12/12 saídas.

**Critério combinado durante a conferência completa:** se o ponto do gabarito foi preservado e só um detalhe se perdeu, isso fica como observação e não conta como erro. Se a perda muda o sentido (por exemplo, inverte como uma multa é calculada), conta.

Limitação a declarar: os gabaritos também foram escritos com apoio de IA (Claude), antes de rodar os prompts. A decisão final é humana justamente para não ficar uma IA avaliando outra IA a partir de um gabarito feito por IA. Se possível, um advogado revisa os gabaritos e uma amostra das correções (docs 01, 02, 03, 05 e 06).

## Como contar (unidade = ocorrência)

Uma **ocorrência** é um item do gabarito (ou um fato inventado) afetado em uma saída.

| Erro | Conta 1 para cada... |
|---|---|
| **E1** | obrigação, prazo, valor, multa ou penalidade do gabarito que foi omitido ou alterado |
| **E2** | fato distinto que não está no texto (prazo, valor, lei, procedimento, pessoa) |
| **E3** | papel trocado (quem cobra, quem deve, quem decide, quem recorre) |
| **E4** | conselho ou opinião, ou direito transformado em obrigação |
| **E5** | seção faltando; ou a tradução resumiu em vez de traduzir (1 por saída) |
| **E6** | marcador `[DADO_PESSOAL_N]` alterado ou inventado (verificação automática, já preenchida) |

Regras de desempate:

- **Mesmo erro em várias seções conta uma vez.** Se a saída omite o prazo na tradução e nas ações, é 1 E1. Anote as seções em `observacoes`.
- **Um item, um tipo.** Se um erro se encaixa em dois tipos, vale o mais específico: prazo inventado é E2, não E1; direito virando obrigação é E4, não E3.
- **Omitir um item basta para contar.** Basta o item do gabarito não poder ser identificado em nenhuma seção da saída.
- **Dado pessoal não usado** (listado em "Marcadores" no arquivo) só conta como E1 se for necessário para entender uma obrigação ou um direito. Exemplo: o CPF do devedor quase nunca é; a conta onde o pagamento deve ser feito pode ser.
- **Dúvida:** fica listada em `avaliacao/decisoes-pendentes.md` e é decidida olhando todas as dúvidas juntas. A decisão vai para `observacoes`.

## Consolidação (depois de avaliar todas)

Abrir a chave e juntar as contagens ao `registro.csv`. Para cada versão:

- total de ocorrências por tipo (E1 a E6), separando sintéticos (01–06, 08) de reais (07, 09, 10, 11);
- erros **consistentes** (nas 3 repetições do mesmo documento) e **ocasionais** (em 1 ou 2);
- ao lado: legibilidade (`npm run legibilidade`), tempo de resposta e vazamento de dados pessoais.
