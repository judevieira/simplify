import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Session } from './session';

/**
 * Passa por toda chamada HTTP:
 * 1. se houver login, coloca o token no cabeçalho Authorization;
 * 2. se a API responder 401 (token vencido ou conta apagada), encerra a sessão
 *    e leva para a tela de login.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const router = inject(Router);
  const token = session.token();

  const isApiCall = request.url.startsWith('/api/');
  const outgoing =
    token !== null && isApiCall
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

  return next(outgoing).pipe(
    catchError((error: unknown) => {
      const isLoginAttempt = request.url.startsWith('/api/auth/');
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        token !== null &&
        !isLoginAttempt
      ) {
        session.logout();
        void router.navigate(['/entrar'], { queryParams: { expirada: 1 } });
      }
      return throwError(() => error);
    }),
  );
};
