import { Routes } from '@angular/router';
import { LoginPage } from './auth/login-page';
import { RegisterPage } from './auth/register-page';
import { TermsPage } from './auth/terms-page';
import { ChatPage } from './chat/chat-page';
import { guestOnly } from './core/guest-only.guard';

export const routes: Routes = [
  { path: '', component: ChatPage, title: 'Simplify' },
  { path: 'c/:id', component: ChatPage, title: 'Conversa · Simplify' },
  { path: 'entrar', component: LoginPage, canActivate: [guestOnly], title: 'Entrar · Simplify' },
  {
    path: 'cadastro',
    component: RegisterPage,
    canActivate: [guestOnly],
    title: 'Criar conta · Simplify',
  },
  { path: 'termos', component: TermsPage, title: 'Termos de Uso · Simplify' },
  { path: '**', redirectTo: '' },
];
