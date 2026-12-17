import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

/** Only the account endpoints get the token; the public endpoints are called exactly as before. */
const accountPath = /^\/api\/(me|owner|admin)(\/|\?|$)/;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = environment.apiUrl.replace(/\/+$/, '');
  if (!req.url.startsWith(base) || !accountPath.test(req.url.slice(base.length))) {
    return next(req);
  }

  const token = inject(AuthService).token();
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
};
