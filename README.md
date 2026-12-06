# Simplify

**Documentos jurídicos explicados em linguagem simples.**

Recebeu um contrato, uma notificação ou uma intimação e não entendeu o que está escrito? Cole o texto ou envie o arquivo, e o Simplify explica, em português do dia a dia, o que o documento diz, o que você precisa fazer e até quando.

### 👉 [Experimente agora: simplify-lovat.vercel.app](https://simplify-lovat.vercel.app)

Funciona no navegador, no computador ou no celular. Não precisa instalar nada nem criar conta.

![Tela inicial do Simplify](docs/imagens/inicio.png)

---

## Por que o Simplify existe

A lei vale para todo mundo, mas a linguagem dos documentos jurídicos não foi feita para todo mundo. Termos como *purgar a mora*, *fiador solidário* ou *perdas e danos* aparecem em contratos de aluguel, cobranças e citações que chegam a pessoas comuns, muitas vezes com prazos curtos e consequências sérias.

Quem tem menos anos de estudo é justamente quem mais encontra barreiras para entender esses papéis. O Simplify nasceu para diminuir essa distância: não para substituir um advogado, mas para que a pessoa saiba o que tem nas mãos antes de decidir o que fazer.

## O que você recebe

Cada documento volta organizado em quatro partes:

| | |
|---|---|
| 📄 **Tradução Cidadã Direta** | O documento inteiro reescrito em frases curtas e palavras do dia a dia, sem perder nenhuma obrigação, valor ou prazo |
| 📝 **Resumo** | A essência em um parágrafo: do que se trata e o que muda na sua vida |
| ✅ **Ações e Prazos** | A lista do que você precisa fazer e até quando |
| 📖 **Glossário** | Os termos técnicos que sobraram, cada um com uma explicação simples |

![Um documento traduzido no Simplify](docs/imagens/traducao.png)

## Converse com seus documentos

Com uma conta gratuita, cada assunto vira uma conversa. Você pode juntar documentos relacionados (o contrato e a notificação de cobrança, por exemplo) e fazer perguntas sobre eles:

> *"Qual é o valor da multa se eu atrasar o aluguel?"*
> *"O que significa purgar a mora?"*
> *"O prazo da notificação é o mesmo do contrato?"*

O Simplify responde com base no que **os seus documentos** dizem. Se a pergunta pedir uma opinião ("vale a pena pagar?", "vou ganhar a causa?"), ele explica que não pode aconselhar e indica onde buscar ajuda, como a Defensoria Pública.

![Perguntas sobre os documentos de uma conversa](docs/imagens/perguntas.png)

## Seus dados protegidos

- **Dados pessoais não saem do servidor.** CPF, RG, CNPJ, CEP, telefone e e-mail são trocados por marcadores *antes* de o texto ir para a inteligência artificial, e devolvidos ao lugar só depois, já no servidor do Simplify. Nos testes, o sistema identificou 95% desses dados, inclusive em formatos variados de diferentes estados.
- **Sem conta, nada fica salvo no seu nome.**
- **Com conta, só você vê o seu histórico**, e os dados pessoais ficam guardados com criptografia.
- **Você pode excluir a conta a qualquer momento**, e tudo o que estiver ligado a ela é apagado na hora.

Os [Termos de Uso](https://simplify-lovat.vercel.app/termos), em linguagem simples, contam exatamente o que é guardado e o que vai para a IA.

## O que o Simplify não faz

Transparência faz parte do produto:

- **Não dá conselho jurídico.** Ele explica o que o documento diz, mas não diz o que você deve fazer nem se uma cláusula é justa.
- **Pode errar.** As explicações são feitas por inteligência artificial, e todo resultado vem com esse aviso. Confira o documento original antes de tomar qualquer decisão.
- **Não substitui um advogado nem a Defensoria Pública**, que atende de graça quem não pode pagar.

## Como usar

| Sem conta | Com conta gratuita |
|---|---|
| Até 2 documentos por dia | Sem limite diário de documentos |
| Tradução nas quatro partes | Tradução nas quatro partes |
| Nada fica salvo | Histórico de conversas, de onde você parar |
| | Perguntas sobre os documentos |
| | Avaliação de cada explicação (👍 👎) |

Aceita texto colado, **PDF**, **Word (DOCX)** e **fotos do documento (JPG ou PNG)**, até 5 MB. Fotos e PDFs escaneados são lidos por reconhecimento de texto (OCR).

<p align="center"><img src="docs/imagens/celular.png" alt="O Simplify no celular" width="320"></p>

## Resultados

O Simplify foi avaliado durante o desenvolvimento, com medições registradas no repositório:

- **Mais fácil de ler.** No índice de legibilidade Flesch adaptado ao português (quanto maior, mais fácil), as traduções ficaram em torno de **49**, contra **31 e 39** nos contratos e notificações originais usados nos testes.
- **Fiel ao original.** O texto da IA (o *prompt*) foi escolhido numa avaliação às cegas entre versões, com 12 documentos, em busca de omissões, valores inventados e mudanças de sentido.
- **Privacidade medida.** **95%** de acerto na detecção de dados pessoais, numa base de teste escrita antes de qualquer ajuste.
- **Mais de 390 testes automáticos** cobrindo regras de negócio, privacidade, telas e erros.

As limitações também estão documentadas, como o tempo de resposta: a primeira tradução de um documento depende do serviço de IA e pode passar de 15 segundos. Documentos repetidos voltam em menos de 1 segundo.

---

## Por dentro do Simplify

Para quem quer saber como funciona por trás da tela:

| Parte | Tecnologia |
|---|---|
| Site | Angular |
| Servidor | NestJS (Node.js), em camadas (Clean Architecture) |
| Banco de dados | PostgreSQL, com Prisma |
| Inteligência artificial | Google Gemini, atrás de uma interface que permite trocar de fornecedor |
| Leitura de arquivos | pdf-parse (PDF), mammoth (Word) e Tesseract.js (OCR) |
| Hospedagem | Vercel (site), Render (servidor), Neon (banco) |

O caminho de um documento: o texto é extraído e anonimizado no servidor → o Simplify procura no cache se esse texto já foi traduzido → se não, envia à IA → devolve os dados pessoais aos seus lugares → calcula as métricas de legibilidade → mostra o resultado.

**Documentação técnica:**
- [Guia de desenvolvimento](docs/desenvolvimento.md): como instalar e rodar o projeto
- [Arquitetura](docs/arquitetura.md) e [regras de negócio](docs/regras-de-negocio.md)
- [Requisitos](docs/requisitos-funcionais.md) e [rastreabilidade](docs/rastreabilidade.md): o que foi pedido e como foi atendido
- [Publicação na internet](docs/deploy.md)

## Sobre o projeto

O Simplify é um Trabalho de Conclusão de Curso, desenvolvido individualmente, com o objetivo de ampliar o acesso à compreensão da lei por pessoas com menor nível de escolaridade.

Desenvolvido por [@judevieira](https://github.com/judevieira).
