import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../core/api-error';
import { AuthApi } from '../core/auth-api';
import { Session } from '../core/session';

/** Mesmas regras da API (RegistrationRules), para avisar antes de enviar. */
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STRONG_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

type Field = 'name' | 'email' | 'password' | 'acceptedTerms';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register-page.html',
})
export class RegisterPage {
  private readonly auth = inject(AuthApi);
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.pattern(EMAIL_FORMAT)]],
    password: ['', [Validators.required, Validators.pattern(STRONG_PASSWORD)]],
    acceptedTerms: [false, Validators.requiredTrue],
  });
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);

  protected showError(field: Field): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  /** Cria a conta e já entra com ela, para a pessoa cair direto no chat. */
  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    try {
      const data = this.form.getRawValue();
      await this.auth.register({ ...data, name: data.name.trim() });
      this.session.start(await this.auth.login(data.email, data.password));
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }
}
