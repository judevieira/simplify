/**
 * Contrato do payload retornado pelo fluxo de simplificação (RN-03).
 * Usado tanto pelo backend (o que o AIEngineStrategy deve produzir e o
 * que fica salvo em Document.translationPayload / TranslationCache.translationPayload)
 * quanto pelo frontend (o que a tela de resultado consome).
 */
export interface SimplificationResult {
  isJuridico: boolean;
  citizenTranslation: string;
  executiveSummary: string;
  actionsAndDeadlines: ActionItem[];
  glossary: GlossaryEntry[];
  /** Assunto curto do documento, usado como título da conversa. */
  subject?: string;
}

export interface ActionItem {
  description: string;
  deadline?: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}

/** Aviso obrigatório que acompanha toda simplificação (RF-10). */
export const AI_DISCLAIMER =
  'Este conteúdo foi gerado por inteligência artificial e não substitui a análise de um advogado';

/** Números calculados localmente depois da resposta da IA. */
export interface SimplificationMetrics {
  /** RNF-04: caracteres do texto enviado pelo usuário. */
  originalChars: number;
  /** RNF-04: caracteres da Tradução Cidadã Direta. */
  simplifiedChars: number;
  /** RNF-07: Flesch PT do texto original. Nulo se não houver palavras. */
  originalReadability: number | null;
  /** RNF-07: Flesch PT da Tradução Cidadã Direta. Nulo se não houver palavras. */
  simplifiedReadability: number | null;
}

/** O que a API devolve para o frontend. */
export interface SimplificationResponse {
  result: SimplificationResult;
  metrics: SimplificationMetrics;
  aiDisclaimer: string;
}

/** Resposta para quem está logado: o documento ficou salvo no histórico. */
export interface SavedSimplificationResponse extends SimplificationResponse {
  documentId: string;
  conversationId: string;
}