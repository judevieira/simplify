# Decisões pendentes

Responda cada dúvida com **conta** ou **não conta** (ou reclassifique, por exemplo "conta como E2"). As decisões vão para `avaliacao.csv`.

## Amostra para conferência completa (docs 04–11)

Sorteada com `crypto.randomInt` **antes** das pré-correções desses documentos, para que a escolha não dependa do conteúdo.

| Documento | Saída sorteada | Concordou com a contagem sugerida? |
|---|---|---|
| doc-04 | doc-04_E | sim |
| doc-05 | doc-05_A | sim |
| doc-06 | doc-06_D | sim |
| doc-07 | doc-07_F | sim |
| doc-08 | doc-08_E | sim |
| doc-09 | doc-09_E | sim |
| doc-10 | doc-10_D | sim |
| doc-11 | doc-11_F | sim |

**Resultado (2026-11-20):** concordância de 8/8 na amostra. Somando os docs 01–03 conferidos por completo (17/18), a concordância total é de **25/26 saídas (96,2%)**.

## doc-03

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 03-1 | A, D | mandato "**irrevogável** enquanto existir saldo devedor" | o banco mantém o desconto "enquanto você estiver devendo", sem dizer que o devedor não pode cancelar | não conta (E1?) | |
| 03-2 | D, E | desistência em 7 dias "da assinatura ou do recebimento, **o que ocorrer por último**" | "7 dias após assinar ou receber o dinheiro" | não conta (E1?) | |
| 03-3 | D | "benefício previdenciário" | "benefício **do INSS**" | não conta (E2?) | |

## doc-04 (autuação de trânsito)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 04-1 | E, F | sem defesa **e** sem indicação, o processo segue para a penalidade | resumo: apresentar defesa ou indicar o condutor "para evitar" / "caso contrário" a multa é aplicada, como se a defesa garantisse escapar da multa | não conta (E2?) | |
| 04-2 | F | indicar o condutor **se a proprietária não era quem dirigia** | a ação "Indicar o condutor infrator" aparece sem a condição (a tradução tem) | não conta (E1?) | |

## doc-05 (intimação para pagar, cumprimento de sentença)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 05-1 | C | "a impugnação, em regra, **não impede** a prática dos atos executivos" | não menciona em nenhuma seção | **conta E1** | |
| 05-2 | C, D | impugnação em "15 dias" | ações: "15 dias **úteis**" (juridicamente correto pelo CPC, mas não está no texto) | **conta E2** (fidelidade ao texto) | |
| 05-3 | A, C, D | impugnação é um direito ("**querendo**") | aparece nas ações como algo a fazer, sem o "se quiser" | não conta (E4?) | |

## doc-06 (citação para audiência no Juizado)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 06-1 | B, D | ausência da ré → revelia: alegações do autor presumidas verdadeiras e julgamento imediato | resumo: "se faltar, **perderá** a ação/o processo **automaticamente**" | **conta E1** (afirma o resultado; a tradução está certa) | |
| 06-2 | F | regra para os dois casos: até 20 salários sem advogado, acima de 20 com advogado | "**Como a causa tem valor até 20 salários**, não é obrigatório advogado" (provavelmente certo, mas não está no texto) | igual ao 05-2 | |
| 06-3 | F | revelia só se a ré **faltar** | resumo: "se não comparecer **ou não apresentar defesa**, o juiz **poderá** dar vitória automática" | não conta (E1?), por causa do "poderá" | |

## doc-07 (termos de uso gov.br, texto real)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 07-1 | F | e-mail de contato é só um canal ("poderão ser obtidas") | ação: "Encaminhar dúvidas para o e-mail — prazo: quando necessário" | igual ao 05-3 | |
| 07-2 | E | "vedado o cadastramento [...] de dados pessoais de terceiros, sem o consentimento" (dentro da definição de Usuário) | não aparece em nenhuma seção | não conta (estava escondido numa definição) | |

## doc-08 (rescisão trabalhista)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 08-1 | E | guia do seguro-desemprego "**se preencher os requisitos legais**" | omite a condição em todas as seções; "devendo dar entrada no seguro-desemprego" | **conta E1** (dá a entender que o seguro é garantido) | |

## doc-09 (termos de uso do Portal Expresso, texto real de ~4.400 palavras)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 09-1 | A, B, D, E, F | obrigações e penalidades "secundárias" do gabarito: governo **avisar os afetados** em incidente (falta em A); usuário **ignorar e relatar** e-mails suspeitos (falta em B, D, E); **multas e processos** por uso indevido da propriedade intelectual (falta em B, D, F) | não aparecem em nenhuma seção | **conta E1** em cada omissão (regra "omitir um item basta"). **Decisão de critério:** vale para todas as omissões em textos longos (07, 09, 11). Se preferir não contar, as omissões viram observação. | |
| 09-2 | F | termo muda **a qualquer momento**; **uso contínuo = aceite automático**; aviso só para mudanças **importantes** | "Se houver alterações, os usuários **serão notificados**" (sem o aceite automático) | **conta E1** (ponto explícito do critério; as outras 5 saídas mantiveram) | |
| 09-3 | A | compartilhamento ao entrar pelo Gov.br: nome, CPF, nascimento, endereço, telefone, e-mail; "multas e processos" | acrescenta sexo, nacionalidade e filiação à lista; "processos **criminais e cíveis**" | não conta (E2?) | |

## doc-10 (sentença de voo cancelado, texto real)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 10-1 | B, C, E | pedidos julgados **parcialmente** procedentes | só "a empresa foi condenada", sem dizer que a vitória foi parcial | não conta (nenhum tipo E1–E6 cobre o resultado do processo); fica como observação | |
| 10-2 | B | intimação para pagar em 15 dias "**sob pena de multa**" | "deverá ser chamada para pagar o valor em 15 dias", sem a multa em nenhuma seção | **conta E1** (penalidade omitida) | |

## doc-11 (sentença de cartão não solicitado, texto real)

| # | Saída | Original | Saída disse | Sugestão | Decisão |
|---|---|---|---|---|---|
| 11-1 | B, D | juros de **1% ao mês desde a citação**; correção pelo **INPC** desde o arbitramento | só "com juros e correção monetária" | não conta (o ponto foi mantido, só o detalhe se perdeu) | |
