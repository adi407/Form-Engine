import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, RegisterRequest, UserProfile } from './auth.models';

const TOKEN_KEY = 'fe_jwt';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _token = signal<string | null>(this.loadToken());
  private readonly _profile = signal<UserProfile | null>(null);

  readonly token = this._token.asReadonly();
  readonly profile = this._profile.asReadonly();
  readonly isLoggedIn = computed(() => !!this._token());
  readonly isAdmin = computed(() => this._profile()?.role === 'ADMIN');

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, request)
      .pipe(tap(res => this.handleAuthResponse(res)));
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, request)
      .pipe(tap(res => this.handleAuthResponse(res)));
  }

  loadProfile(): Observable<UserProfile> {
    return this.http
      .get<UserProfile>(`${environment.apiUrl}/auth/me`)
      .pipe(tap(profile => this._profile.set(profile)));
  }

  logout(): void {
    this._token.set(null);
    this._profile.set(null);
    localStorage.removeItem(TOKEN_KEY);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this._token();
  }

  clearToken(): void {
    this._token.set(null);
    this._profile.set(null);
    localStorage.removeItem(TOKEN_KEY);
  }

  private handleAuthResponse(res: AuthResponse): void {
    this._token.set(res.token);
    localStorage.setItem(TOKEN_KEY, res.token);
    this._profile.set({ id: '', email: res.email, role: res.role, createdAt: '' });
  }

  private loadToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }
}
