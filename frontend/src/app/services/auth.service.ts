import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { User } from '../models/user.model';
import { API_BASE_URL } from '../api-config';

const TOKEN_KEY = 'tablehop_token';
const SESSION_KEY = 'tablehop_current_user';

export interface AuthResult {
  success: boolean;
  message: string;
}

interface LoginResponse {
  token: string;
  user: User;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _currentUser = signal<User | null>(this.loadCachedUser());
  readonly currentUser = this._currentUser.asReadonly();

  readonly isLoggedIn = computed(() => this._currentUser() !== null);
  readonly isAdmin = computed(() => this._currentUser()?.role === 'admin');
  readonly isCustomer = computed(() => this._currentUser()?.role === 'customer');

  constructor() {
    // Optimistically restore from cache, then confirm the token is still valid in the background.
    if (localStorage.getItem(TOKEN_KEY)) {
      this.http.get<User>(`${API_BASE_URL}/auth/me`).subscribe({
        next: (user) => this.setSession(user, localStorage.getItem(TOKEN_KEY)!),
        error: () => this.clearSession(),
      });
    }
  }

  private loadCachedUser(): User | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private setSession(user: User, token: string): void {
    this._currentUser.set(user);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  private clearSession(): void {
    this._currentUser.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
  }

  login(email: string, password: string): Observable<AuthResult> {
    return this.http.post<LoginResponse>(`${API_BASE_URL}/auth/login`, { email, password }).pipe(
      tap((res) => this.setSession(res.user, res.token)),
      map(() => ({ success: true, message: 'Logged in successfully.' })),
      catchError((err) =>
        of({ success: false, message: err.error?.error ?? 'Invalid email or password.' }),
      ),
    );
  }

  register(name: string, email: string, password: string): Observable<AuthResult> {
    return this.http.post<LoginResponse>(`${API_BASE_URL}/auth/register`, { name, email, password }).pipe(
      tap((res) => this.setSession(res.user, res.token)),
      map(() => ({ success: true, message: 'Account created successfully.' })),
      catchError((err) =>
        of({ success: false, message: err.error?.error ?? 'Could not create account.' }),
      ),
    );
  }

  logout(): void {
    this.clearSession();
  }
}
