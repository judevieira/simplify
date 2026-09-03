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
}

export interface ActionItem {
  description: string;
  deadline?: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}