import { ClarificationContext } from '../../domain/ai/clarification-context';

export function buildClarificationMessage(
  context: ClarificationContext,
): string {
  const documents = context.documents
    .map(
      (document, index) =>
        `<documento numero="${index + 1}" titulo="${document.title}">\n${document.text}\n</documento>`,
    )
    .join('\n');

  const history = context.history
    .map(
      (exchange) =>
        `<troca>\n<pergunta>${exchange.question}</pergunta>\n<resposta>${exchange.answer}</resposta>\n</troca>`,
    )
    .join('\n');

  return [
    `<documentos>\n${documents}\n</documentos>`,
    `<conversa_anterior>\n${history}\n</conversa_anterior>`,
    `<pergunta>${context.question}</pergunta>`,
  ].join('\n\n');
}
