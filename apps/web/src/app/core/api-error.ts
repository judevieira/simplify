import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody } from '@simplify/shared';

const OFFLINE_MESSAGE =
  'Não foi possível falar com o servidor. Verifique sua internet e tente novamente.';
const GENERIC_MESSAGE = 'Algo deu errado. Tente novamente.';

/** O que a tela precisa saber de um erro da API. */
export interface ApiErrorInfo {
  /** Frase para mostrar à pessoa. */
  message: string;
  /** Código HTTP; 0 quando não houve resposta (sem internet, servidor fora). */
  status: number;
  /** Código da API, como "DAILY_LIMIT_REACHED". Nulo se não houver. */
  code: string | null;
  /** Vale a pena tentar de novo sem mudar nada (IA fora do ar, sem conexão). */
  retryable: boolean;
}

export function apiErrorInfo(error: unknown): ApiErrorInfo {
  if (!(error instanceof HttpErrorResponse)) {
    return { message: GENERIC_MESSAGE, status: -1, code: null, retryable: false };
  }
  if (error.status === 0) {
    return { message: OFFLINE_MESSAGE, status: 0, code: null, retryable: true };
  }
  const body = error.error as Partial<ApiErrorBody> | null;
  return {
    message: typeof body?.message === 'string' ? body.message : GENERIC_MESSAGE,
    status: error.status,
    code: typeof body?.error === 'string' ? body.error : null,
    retryable: error.status === 503 || error.status === 504,
  };
}

/** Atalho: só a frase do erro. */
export function apiErrorMessage(error: unknown): string {
  return apiErrorInfo(error).message;
}
