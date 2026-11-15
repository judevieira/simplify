export class UnreadableInputError extends Error {
  constructor() {
    super(
      'Não consegui identificar um conteúdo legível neste trecho. Por favor, envie o texto do documento ou anexe o arquivo para que eu possa te ajudar!',
    );
    this.name = 'UnreadableInputError';
  }
}
