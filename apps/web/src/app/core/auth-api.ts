import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { LoginResponse } from '@simplify/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from './api-url';

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  acceptedTerms: boolean;
}

/** Chamadas de cadastro e login. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);

  async register(data: RegisterData): Promise<void> {
    await firstValueFrom(this.http.post(apiUrl('/auth/cadastro'), data));
  }

  login(email: string, password: string): Promise<LoginResponse> {
    return firstValueFrom(this.http.post<LoginResponse>(apiUrl('/auth/login'), { email, password }));
  }

  /** Exclui a conta e tudo ligado a ela (RF-15). Pede a senha para confirmar. */
  async deleteAccount(password: string): Promise<void> {
    await firstValueFrom(this.http.delete(apiUrl('/conta'), { body: { password } }));
  }
}
