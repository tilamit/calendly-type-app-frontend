import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { User } from '../models/user.model';
import { environment } from '../../../environments/environment';
import { ActivatedRoute, Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly currentUser = new BehaviorSubject<User | null>(null);
  public readonly user$ = this.currentUser.asObservable();

  constructor(private http: HttpClient, private router: Router) {
    this.loadStoredUser();
  }

  initiateGoogleAuth(): void {
    this.http.get<any>(`${environment.apiUrl}/api/Auth/google`).subscribe({
      next: (response) => {
        //Use Bracket Notation to access the exact property name "AuthUrl"
        //This handles PascalCase, camelCase, or custom names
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

  handleCallback(code: string): Observable<User> {
    return this.http.post<{ token: string; user: User }>(
      `${environment.apiUrl}/api/Auth/google/callback`,
      { code }
    ).pipe(
      tap(this.storeAuth),
      map(res => res.user)
    );
  }

  isAuthenticated(): boolean {
    return this.currentUser.value !== null;
  }

  getCurrentUser(): User | null {
    return this.currentUser.value;
  }

  private loadStoredUser(): void {
    const stored = localStorage.getItem('current_user');
    const user = stored ? JSON.parse(stored) : null;
    this.currentUser.next(user);
  }

  private storeAuth(response: { token: string; user: User }): void {
    localStorage.setItem('auth_token', response.token);
    localStorage.setItem('current_user', JSON.stringify(response.user));
    this.currentUser.next(response.user);
  }
}
