/** Dados públicos de quem está logado. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

/** Resposta de POST /auth/login. */
export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

/** Formato de todo erro devolvido pela API. */
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
}
