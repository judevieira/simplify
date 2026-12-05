import { computed, Injectable, signal } from '@angular/core';
import { AuthUser, LoginResponse } from '@simplify/shared';

const STORAGE_KEY = 'simplify.session';

interface StoredSession {
  accessToken: string;
  user: AuthUser;
}

/**
 * Quem está logado. Guarda o token e o usuário no navegador (localStorage)
 * para a pessoa continuar logada depois de recarregar a página.
 */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly current = signal<StoredSession | null>(Session.restore());

  readonly user = computed(() => this.current()?.user ?? null);
  readonly isLoggedIn = computed(() => this.current() !== null);

  token(): string | null {
    return this.current()?.accessToken ?? null;
  }

  start(login: LoginResponse): void {
    const session: StoredSession = { accessToken: login.accessToken, user: login.user };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.current.set(session);
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.current.set(null);
  }

  /** Lê a sessão guardada; descarta se estiver corrompida ou vencida. */
  private static restore(): StoredSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        return null;
      }
      const session = JSON.parse(raw) as StoredSession;
      if (isExpired(session.accessToken)) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }
}

/** O token JWT traz a data de validade (`exp`, em segundos) no meio dele. */
function isExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return exp !== undefined && exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}
