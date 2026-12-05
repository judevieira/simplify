export interface NewClarificationQuery {
  conversationId: string;
  question: string;
  answer: string;
  wasRefused: boolean;
  anonymizationMap: string;
}

export interface ClarificationQuery extends NewClarificationQuery {
  id: string;
  createdAt: Date;
}
