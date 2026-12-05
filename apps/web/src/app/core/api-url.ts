import { environment } from '../../environments/environment';

/** Monta o endereço completo de uma rota da API, ex.: apiUrl('/conversas'). */
export function apiUrl(path: string): string {
  return `${environment.apiUrl}${path}`;
}

/** true se o endereço é da nossa API (para o interceptor saber onde pôr o token). */
export function isApiUrl(url: string): boolean {
  return url.startsWith(`${environment.apiUrl}/`);
}
