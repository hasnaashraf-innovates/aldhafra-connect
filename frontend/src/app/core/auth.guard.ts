import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Account pages need a signed-in person. Anyone else is sent to Cognito's sign-in page. */
export const signedInGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isSignedIn()) return true;
  if (!auth.enabled) return inject(Router).parseUrl('/');
  void auth.signIn(state.url);
  return false;
};
