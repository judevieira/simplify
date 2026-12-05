import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Session } from './session';

/** Quem já está logado não precisa ver as telas de login e cadastro. */
export const guestOnly: CanActivateFn = () =>
  inject(Session).isLoggedIn() ? inject(Router).createUrlTree(['/']) : true;
