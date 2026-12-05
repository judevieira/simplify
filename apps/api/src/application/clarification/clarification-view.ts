/** Uma troca do chat da pasta, como a API devolve, com os dados reais. */
export interface ClarificationView {
  id: string;
  question: string;
  answer: string;
  wasRefused: boolean;
  createdAt: Date;
  aiDisclaimer: string;
}
