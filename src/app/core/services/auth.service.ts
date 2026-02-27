import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { map, tap, catchError, switchMap } from 'rxjs/operators';
import { User } from '../models/user.model';
import { environment } from '../../../environments/environment';
import { Router } from '@angular/router';

// Update the interface to match backend response
interface AuthResponse {
  token: string;
  expiresAt: string;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUser = new BehaviorSubject<User | null>(null);
  public readonly user$ = this.currentUser.asObservable();

  // NEW: Token refresh state
  private isRefreshing = false;
  private refreshTokenSubject: BehaviorSubject<string | null> = new BehaviorSubject<string | null>(null);

  constructor(private http: HttpClient, private router: Router) {
    this.loadStoredUser();

    // NEW: Check token expiry periodically
    setInterval(() => {
      this.checkTokenExpiry();
    }, 60000); // Check every minute
  }

  initiateGoogleAuth(): void {
    this.http.get<any>(`${environment.apiUrl}/api/Auth/google`).subscribe({
      next: (response) => {
        const authUrl = response['authUrl'];
        console.log('URL Found:', authUrl);

        if (authUrl) {
          window.location.href = authUrl;
        } else {
          console.error('Property "AuthUrl" not found in:', response);
        }
      },
      error: (err) => console.error('Backend Error:', err)
    });
  }

  // MODIFIED: Handle callback with updated response type
  handleCallback(code: string): Observable<User> {
    return this.http.post<AuthResponse>(
      `${environment.apiUrl}/api/Auth/google/callback`,
      { code }
    ).pipe(
      tap(response => this.storeAuth(response)),
      map(res => res.user)
    );
  }

  // NEW METHOD: Refresh JWT token
  refreshToken(): Observable<AuthResponse> {
    const currentUser = this.currentUser.value;
    if (!currentUser) {
      return throwError(() => new Error('No user logged in'));
    }

    // Prevent multiple refresh requests
    if (this.isRefreshing) {
      return this.refreshTokenSubject.pipe(
        switchMap(token => {
          if (token) {
            return this.http.get<{ isValid: boolean }>(
              `${environment.apiUrl}/api/Auth/validate?token=${token}`
            ).pipe(
              map(() => ({ token } as AuthResponse))
            );
          }
          return throwError(() => new Error('Refresh failed'));
        })
      );
    }

    this.isRefreshing = true;
    this.refreshTokenSubject.next(null);

    return this.http.post<AuthResponse>(`${environment.apiUrl}/api/Auth/refresh`, {
      userId: currentUser.id
    }).pipe(
      tap(response => {
        this.isRefreshing = false;

        // Update stored JWT token
        localStorage.setItem('auth_token', response.token);
        localStorage.setItem('jwt_expiry', response.expiresAt);

        this.refreshTokenSubject.next(response.token);

        // Update current user
        this.currentUser.next(response.user);
      }),
      catchError(error => {
        this.isRefreshing = false;

        // If refresh fails with requiresReauth, force logout
        if (error.error?.requiresReauth) {
          this.logout();
        }

        return throwError(() => error);
      })
    );
  }

  // NEW METHOD: Check token expiry and refresh if needed
  private checkTokenExpiry(): void {
    const currentUser = this.currentUser.value;
    if (!currentUser) return;

    const jwtExpiry = localStorage.getItem('jwt_expiry');

    if (jwtExpiry) {
      const expiryDate = new Date(jwtExpiry);
      const now = new Date();

      // If token expires in less than 5 minutes, refresh it
      const fiveMinutes = 5 * 60 * 1000;
      if (expiryDate.getTime() - now.getTime() < fiveMinutes) {
        console.log('JWT expiring soon, refreshing...');
        this.refreshToken().subscribe({
          error: (error) => {
            console.error('Token refresh failed:', error);
            this.logout();
          }
        });
      } else if (expiryDate <= now) {
        // Token already expired
        console.log('JWT expired, attempting refresh...');
        this.refreshToken().subscribe({
          error: () => this.logout()
        });
      }
    }
  }

  // NEW METHOD: Validate token with backend
  validateToken(): Observable<{ isValid: boolean; requiresRefresh: boolean }> {
    const token = this.getToken();
    if (!token) {
      return throwError(() => new Error('No token'));
    }

    return this.http.get<{ isValid: boolean; requiresRefresh: boolean }>(
      `${environment.apiUrl}/api/Auth/validate`,
      { params: { token } }
    );
  }

  // MODIFIED: Store auth data with expiry
  private storeAuth(response: AuthResponse): void {
    localStorage.setItem('auth_token', response.token);
    localStorage.setItem('current_user', JSON.stringify(response.user));
    localStorage.setItem('jwt_expiry', response.expiresAt);

    this.currentUser.next(response.user);
  }

  // MODIFIED: Check authentication with expiry
  isAuthenticated(): boolean {
    const user = this.currentUser.value;
    if (!user) return false;

    const jwtExpiry = localStorage.getItem('jwt_expiry');
    if (jwtExpiry && new Date(jwtExpiry) <= new Date()) {
      return false;
    }

    return true;
  }

  getCurrentUser(): User | null {
    return this.currentUser.value;
  }

  // NEW METHOD: Get token for interceptor
  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  // MODIFIED: Load stored user with expiry check
  private loadStoredUser(): void {
    const stored = localStorage.getItem('current_user');
    const user = stored ? JSON.parse(stored) : null;

    if (user) {
      const jwtExpiry = localStorage.getItem('jwt_expiry');
      if (jwtExpiry && new Date(jwtExpiry) <= new Date()) {
        // Try to refresh before logging out
        this.refreshToken().subscribe({
          error: () => this.logout()
        });
        return;
      }

      this.currentUser.next(user);
    }
  }

  // MODIFIED: Clear all stored data on logout
  logout(): void {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('current_user');
    localStorage.removeItem('jwt_expiry');

    this.currentUser.next(null);
    this.refreshTokenSubject.next(null);

    this.router.navigate(['/auth/login']);
  }
}
