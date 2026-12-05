/**
 * Tudo o que a IA recebe para responder uma pergunta da pasta.
 * Todos os textos já chegam anonimizados, com um único mapa de marcadores.
 */
export interface ClarificationContext {
  /** Documentos da pasta, em ordem de envio. */
  documents: ContextDocument[];
  /** Últimas perguntas e respostas da pasta, em ordem cronológica. */
  history: ContextExchange[];
  /** A pergunta que o usuário acabou de fazer. */
  question: string;
}

export interface ContextDocument {
  title: string;
  text: string;
}

export interface ContextExchange {
  question: string;
  answer: string;
}
