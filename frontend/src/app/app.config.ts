import {
  APP_INITIALIZER, ApplicationConfig, provideZoneChangeDetection
} from '@angular/core';
import {
  provideRouter, withComponentInputBinding, withViewTransitions
} from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { catchError, firstValueFrom, of } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthService } from './core/auth/auth.service';

function initializeAuth(auth: AuthService) {
  return (): Promise<void> => {
    if (!auth.getToken()) return Promise.resolve();
    // Silently restore session; clear token if expired/invalid
    return firstValueFrom(
      auth.loadProfile().pipe(
        catchError(() => { auth.clearToken(); return of(null); })
      )
    ).then(() => undefined);
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding(), withViewTransitions()),
    provideHttpClient(
      withInterceptors([authInterceptor, errorInterceptor])
    ),
    provideAnimationsAsync(),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeAuth,
      deps: [AuthService],
      multi: true
    }
  ]
};
