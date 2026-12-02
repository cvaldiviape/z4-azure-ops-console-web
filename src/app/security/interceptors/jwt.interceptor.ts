import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { JwtService } from '../services/jwt.service';

// Agrega el token a todas las peticiones, menos a las de auth-service (login: ahí todavía no hay token).
export const jwtInterceptor: HttpInterceptorFn = (request, next) => {
  const jwtService = inject(JwtService);
  const authorizationHeader = jwtService.getAuthorizationHeader();
  const isAuthRequest = request.url.startsWith(environment.authUrl);

  if (isAuthRequest || !authorizationHeader) {
    return next(request);
  }

  const requestWithToken = request.clone({ setHeaders: { Authorization: authorizationHeader } });
  return next(requestWithToken);
};
