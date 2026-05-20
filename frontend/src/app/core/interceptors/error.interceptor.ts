import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        // Don't redirect on the profile-check call itself — let startup handle it
        if (!req.url.includes('/auth/me')) {
          authService.logout();
        }
        return throwError(() => error);
      }

      if (error.status === 403) {
        snackBar.open('Access denied', 'Close', {
          duration: 4000,
          panelClass: ['snack-error']
        });
        return throwError(() => error);
      }

      const message = error.error?.error
        ?? error.error?.message
        ?? error.message
        ?? 'An unexpected error occurred';

      if (error.status >= 500) {
        snackBar.open(`Server error: ${message}`, 'Close', {
          duration: 6000,
          panelClass: ['snack-error']
        });
      }

      return throwError(() => error);
    })
  );
};
