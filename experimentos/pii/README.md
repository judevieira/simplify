# RNF-12: recall da detecção de dados pessoais

Meta (RNF-12): recall ≥ 90% sobre os tipos da RN-10 (CPF, CNPJ, RG, CEP, telefone, e-mail), medido numa base de documentos de referência com os dados marcados.

## Bases

| Base | Arquivo | Dados | Para quê |
|---|---|---|---|
| Corpus | `corpus-gabarito.json` (sobre `experimentos/corpus/`) | 40 | Os 12 documentos do experimento. Gabarito feito à mão a partir de uma busca ampla (qualquer sequência longa de dígitos ou "@"), sem usar as regex avaliadas |
| Variações | `variacoes.txt` | 48 | Formatos vistos em documentos reais (CPF sem pontuação, RG de outros estados, telefone com +55, CEP sem hífen…). **Usada para ajustar as regex** |
| Validação | `validacao.txt` | 40 | Escrita **antes** do ajuste e nunca usada para ajustar. Inclui de propósito formatos que o ajuste não pretendia cobrir. **É a medida que vale** |

Os documentos sintéticos do corpus foram escritos por quem escreveu as regex, com os formatos que elas esperam; por isso o corpus sozinho superestima o recall.

## Critério

Um dado conta como detectado só se **todos** os seus dígitos (no e-mail, todos os caracteres) foram trocados por marcador. Cobertura parcial (ex.: só o número do telefone, sem o DDD) não entra no recall e aparece à parte. Trechos trocados que não estão no gabarito são listados como falsos positivos.

## Como rodar

```
cd apps/api
node -r ts-node/register/transpile-only ../../experimentos/pii/medir-recall.ts [saida.json]
```

Não usa banco nem IA.

## Resultados (05/12/2026)

| Base | Antes do ajuste | Depois do ajuste |
|---|---|---|
| Corpus (40) | 95,0% | 100% |
| Variações (48) | 70,8% | 100% *(usada no ajuste)* |
| **Validação (40)** | **75,0%** | **95,0%** |
| Total (128) | 79,7% | 98,4% |

Recall por tipo na validação, depois do ajuste: CPF, CNPJ, RG, CEP e e-mail 100%; telefone 80% (8 de 10).

- Falsos positivos: 1 antes e 1 depois (um RENAVAM de 11 dígitos, confundido com CPF), inclusive nos 4 documentos públicos longos do corpus.
- Escaparam na validação: telefone sem nenhum separador (`4832224455`) e com ponto (`(48) 3025.4400`), dois dos formatos deixados de fora de propósito.
- Arquivos: `resultado-antes.json` e `resultado-depois.json`.

## O que mudou nas regex (`apps/api/src/domain/anonymization/anonymizer.ts`)

- CPF: aceita ponto no lugar do hífen e espaços entre os grupos.
- CNPJ: aceita ponto no lugar da barra.
- Telefone: DDD sem parênteses, `+55`, nono dígito separado por espaço, espaço no lugar do hífen; números 0800/0300/0500/0900.
- CEP só com dígitos: apenas logo depois da palavra "CEP".
- RG fora do padrão de SP (`1.234.567`, `MG-12.345.678`, `1098765432`, `7654321`): apenas logo depois de "RG" ou "identidade".

As duas travas por palavra-chave existem para que números soltos de 7 ou 8 dígitos (protocolos, matrículas) não virem marcador.

## Limitações

- As três bases foram escritas pela mesma pessoa que escreveu as regex; a de validação reduz, mas não elimina, esse viés.
- 128 dados ao todo; a amostra de cada tipo é pequena (14 a 29).
- Formatos fora do previsto continuam escapando (telefone sem separador, separadores incomuns, dados quebrados entre linhas).
- Nomes e endereços estão fora do escopo da RN-10 e chegam à IA.
