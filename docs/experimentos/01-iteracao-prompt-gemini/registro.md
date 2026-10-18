# Experimento 01 — Iteração do prompt do Gemini

**Data:** 07/10/2026
**Fase:** 5.3 (motor de IA), antes da implementação do `GeminiEngine`
**Ferramenta:** `apps/api/scripts/prototype-gemini.mjs`, chamando a API REST `generateContent` com saída estruturada (`responseMimeType: application/json` + `responseSchema` espelhando o `SimplificationResult`)

> **Para o TCC:** este experimento é evidência de dois riscos reais do uso de LLM em texto jurídico — alucinação (um prazo que não existia no texto) e troca de sujeito (atribuir a uma parte o que o texto atribui a outra) — e de como ajustes no prompt os mitigaram. Usar na seção de metodologia/resultados da monografia, junto com os arquivos desta pasta. Mostra também que o prompt reduz erros mas não os elimina, o que justifica o aviso de transparência (RF-10) e o feedback do usuário (RN-11).

## Objetivo

Validar, antes de escrever o código definitivo, o ponto que o briefing aponta como de maior risco: se o Gemini entrega simplificação de qualidade, respeitando RN-02, RN-03 e RN-06, no formato estruturado esperado.

## Entradas

| Arquivo | Descrição |
|---|---|
| `entrada-juridica.txt` | Trecho de decisão em juridiquês extremo (execução, preclusão, homologação do valor, mandado de penhora, honorários, direito de embargar) |
| `entrada-nao-juridica.txt` | Notícia de futebol, para validar a classificação `isJuridico` (RF-11) |
| `entrada-com-marcadores.txt` | Cláusula de aluguel já anonimizada, com `[DADO_PESSOAL_1..4]`, para validar a preservação dos marcadores (RN-10) |

## Prompt v1 → v2

O prompt v1 tinha 8 regras (avaliar se é jurídico pelo teor; não alterar o sentido; as quatro seções; não aconselhar; manter os marcadores `[DADO_PESSOAL_N]`). A v2 acrescentou/reescreveu três:

| Regra v2 | Motivo |
|---|---|
| **3.** Usar apenas informações escritas no texto; não acrescentar prazos, valores, leis, procedimentos, pessoas ou fatos | A v1 inventou um prazo |
| **4.** Manter exatamente quem faz o quê; se o texto for ambíguo ou parecer errado, traduzir como está, sem corrigir | A v1 trocou o sujeito |
| **7.** `actionsAndDeadlines` só com obrigações impostas pelo texto, com o prazo como aparece (vazio se não houver); direitos vão na tradução, descritos como direitos | A v1 transformou um direito em tarefa |

O texto completo do prompt v2 está no `SYSTEM_INSTRUCTION` do script.

## Resultados

### Texto jurídico

| Critério | v1 (`gemini-3.5-flash`) | v2 (`gemini-3.5-flash`) | v2 (`gemini-3.8-flash`) |
|---|---|---|---|
| Prazo inventado | **Sim**: "15 dias úteis", ausente do texto | Não (`deadline` vazio) | Não (sem ações) |
| Quem perdeu o prazo | **Trocado**: "quem devia" | Correto: "acionante" | Correto: "quem entrou com a ação" |
| Direito de embargar | Virou tarefa ("Apresentar defesa ou pagar") | Descrito como direito | Descrito como direito |
| Fatos fora do texto | "oficial de justiça" | Pequenos acréscimos de palavras ("poderia ter salvado essa chance", "dívida acumulada") | Nenhum identificado |
| Preclusão consumativa x temporal | Fundidas em um termo | Separadas no glossário | Separadas no glossário **e** explicadas na tradução |
| Termos no glossário | 8 | 14 | 8 |

Arquivos: `v1-gemini-3.5-flash.json`, `v2-gemini-3.5-flash.json`, `v2-gemini-3.8-flash.json`.

### Texto não jurídico

`gemini-3.5-flash` com prompt v2: `isJuridico: false` e demais campos vazios, como esperado. Arquivo: `teste-nao-juridico-gemini-3.5-flash.json`.

### Texto com marcadores

`gemini-3.5-flash` com prompt v2 (arquivo `teste-marcadores-gemini-3.5-flash.json`):

- Os quatro marcadores aparecem na tradução exatamente como na entrada, o que permite ao `Anonymizer.restore()` reinserir os dados originais.
- Prazos preservados: "até o dia 10" e "mais de 30 dias".
- A ação de despejo foi descrita como direito do locador, sem conselho de conduta.
- `actionsAndDeadlines` contém apenas a obrigação de pagar, com o prazo do texto.
- Observação: a tradução se dirige ao leitor como inquilino ("Você, que é o inquilino..."). O texto não diz qual parte está lendo; quem envia o documento pode ser o locador. Avaliar uma regra para não presumir o papel do leitor.

## Observações sobre os modelos

- `gemini-2.5-flash`: aparece na listagem, mas retorna HTTP 404 ("não disponível para novos usuários").
- `gemini-3.5-flash`: respondeu em todas as tentativas, ~8 s.
- `gemini-3.8-flash`: qualidade igual ou superior à do 3.5, mas retornou HTTP 503 ("alta demanda") em parte das tentativas. Instabilidade intermitente do serviço — evidência prática da necessidade do RNF-05 (degradação graciosa).

## Conclusões

1. Saída estruturada com schema produziu JSON válido em todas as respostas bem-sucedidas.
2. As regras 3, 4 e 7 corrigiram os três problemas da v1.
3. O prompt reduz, mas não elimina, acréscimos do modelo.
4. A classificação de texto não jurídico funcionou.
5. Os marcadores de anonimização foram preservados, viabilizando a reinserção local dos dados (RN-10).

## Pendências

- [x] Teste com marcadores `[DADO_PESSOAL_N]` na entrada: verificar se aparecem intactos na saída.
- [ ] Decidir modelo principal e estratégia para o 503 (ex: modelo principal + modelo reserva).
- [ ] Avaliar regra no prompt para não presumir qual parte do documento é o leitor.
