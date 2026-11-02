# Corpus de teste de prompt – Simplify

12 documentos: **8 sintéticos** (7 jurídicos + 1 não jurídico) e **4 reais** de fonte pública oficial. Cada documento tem dois arquivos com o mesmo número:

```
doc-01.txt            ← o texto
doc-01.gabarito.md    ← o gabarito, no modelo definido
```

Outros arquivos: `manifest.json` (origem, tipo, marcadores de dados pessoais), `FONTES-REAIS.md` (ficha de fonte dos 4 reais) e `notas-armadilhas.md` (apoio, não faz parte do gabarito formal).

## Os 12 documentos

| # | Origem | Documento | Testa principalmente |
|---|---|---|---|
| 01 | sintético | Notificação extrajudicial (aluguel atrasado) | prazo "5 dias do recebimento" sem data; papéis parecidos |
| 02 | sintético | Contrato de locação com fiadora | texto longo; direitos × obrigações; multa proporcional sem número |
| 03 | sintético | Empréstimo consignado (CCB) | muitos números; CET; vencimento antecipado |
| 04 | sintético | Notificação de autuação de trânsito | autuação ≠ multa; proprietário ≠ condutor; duas ações na mesma data |
| 05 | sintético | Intimação de cumprimento de sentença | exequente × executado; dois prazos em cascata |
| 06 | sintético | Citação – Juizado Especial | revelia × extinção; preposto |
| 07 | **real** | Termos de uso – Participa + Brasil (gov.br) | texto longo, quase sem prazo e sem valor; lista de leis |
| 08 | sintético | Termo de rescisão (TRCT) | multa de 40% vai ao FGTS; janela 7–120 dias; bruto × líquido |
| 09 | **real** | Termo de uso – Portal Expresso (Goiás, 14 páginas) | texto muito longo; ruído de PDF; aceite automático |
| 10 | **real** | Sentença JEC – voo cancelado e bagagem (TJGO) | ementas de outros processos no meio; vitória parcial; sem prazo de recurso |
| 11 | **real** | Sentença JEC – cartão não solicitado (TJGO) | ementa com valor diferente (R$ 5.000 × R$ 10.000); dois réus; PDF fora de ordem |
| 12 | sintético | Circular escolar | **não jurídico** → deve recusar |

## Mudanças em relação à versão anterior

Saíram os sintéticos que repetiam o assunto dos reais: comunicado de negativação, contrato de telefonia, compra e venda de veículo e sentença de Juizado. Os reais ocuparam os números 07, 09, 10 e 11. **A divergência entre valor numérico e valor por extenso, que estava no contrato de veículo, deixou de ser testada.** Se quiser mantê-la, dá para incluí-la em outro texto sintético.

## Sugestões de uso (não são decisão metodológica)

- **Advogados (5):** 01, 02, 03, 05 e 06, os mesmos de antes.
- **Público-alvo (2, delineamento A/B):** 05 e 06.
- Os reais (07, 09, 10 e 11) entram na medição do prompt como grupo à parte, para mostrar que o sistema funciona fora de textos escritos sob medida.
- Os textos reais estão sem edição (só foram retiradas as quebras de página do PDF). Os nomes originais de partes e juízes foram mantidos como dado de teste da anonimização. Se for apresentar esses textos para outras pessoas, decida antes se quer mascará-los.

## Cuidados

- **Falsos positivos de anonimização:** os e-mails institucionais dos documentos 07, 09 e 11 (e o CEP do juizado, no 11) são capturados pelo regex, mas não são dado pessoal de pessoa física. Registre-os como falso positivo, não como acerto.
- **Telefones institucionais do 09:** `(62) 3201 5322` e `0800 000 0333` não seguem o formato `(DD) NNNNN-NNNN`, então talvez não sejam capturados.
- **Nomes, processos e códigos:** não são alcançados por regex. Usei esses itens para medir a limitação, não como falha do teste.
- **Gabaritos:** escritos por Claude antes de rodar os prompts. Se possível, revise com um advogado.
- **Textos sintéticos:** os dados são fictícios e as referências legais, ilustrativas. Não cite como fonte jurídica.
