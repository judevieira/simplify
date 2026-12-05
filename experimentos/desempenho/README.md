# RNF-09: tempo de resposta da tradução

Meta (RNF-09): documento de até 5.000 caracteres traduzido em até 15 s em 95% das requisições.

## Dados

1. **Histórico dos experimentos** (`experimentos/registro.csv`): 85 tempos de chamada ao Gemini (`gemini-3.5-flash`) durante a avaliação dos prompts v1, v2 e v3, sem custo novo. O tempo inclui as novas tentativas quando a chamada falhou.
2. **Medição nova** (`medicoes.csv`, script `medir-tempo.ts`): fluxo completo do servidor (anonimizar → IA → restaurar → métricas), prompt em produção, sem cache. Limitada a 3 chamadas para preservar a cota gratuita do Gemini.

## Resultados (05/12/2026)

Histórico, documentos de até 5.000 caracteres (8 documentos do corpus):

| Recorte | n | Mediana | p95 | ≤ 15 s |
|---|---|---|---|---|
| Todas | 56 | 18,5 s | 72,2 s | 27% |
| Acertou na 1ª tentativa | 34 | 18,5 s | 36,9 s | 29% |
| Precisou de nova tentativa | 22 | 18,4 s | 88,2 s | 23% |
| Prompt v3 (o usado no produto) | 8 | 17,1 s | 59,4 s | 25% |

Medição nova:

| Documento | Caracteres | Tempo | Observação |
|---|---|---|---|
| doc-12 | 1.044 | 3,5 s | Recusado como não jurídico (é o bilhete escolar do corpus); não é uma tradução |
| doc-04 | 2.206 | 14,9 s | Modelo principal |
| doc-02 | 3.504 | 14,4 s | Modelo principal |

Na fase 7, uma tradução do doc-02 levou 66 s: o modelo principal estourou o tempo limite (60 s) e o reserva respondeu.

## Conclusão

O RNF-09 **não é atendido de forma consistente**. Quando o modelo principal responde de primeira, documentos de 2 a 3,5 mil caracteres ficam no limite (14 a 15 s); no histórico, só cerca de um quarto das traduções ficou em até 15 s, e a cauda (p95) passa de 1 minuto. O tempo é dominado pelo serviço externo de IA; o processamento local (anonimização, restauração, métricas) leva milissegundos. O cache resolve repetições (0,3 s no teste da fase 7), mas não a primeira tradução.

Caminhos possíveis, não implementados: tempo limite menor antes de passar ao modelo reserva (hoje 60 s), modelo mais rápido como principal, ou resposta em partes (streaming) para a pessoa começar a ler antes.

## Limitações

- Amostra nova de só 3 medições (limite de cota), num único horário.
- O histórico usou prompts diferentes (v1, v2, v3) e foi medido só na chamada à IA.
- Plano gratuito do Gemini: sem garantia de latência; horários de pico afetam o resultado.
