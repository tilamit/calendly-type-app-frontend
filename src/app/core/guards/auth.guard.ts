// core/guards/auth.guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { map, catchError, of } from 'rxjs';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  console.log('AuthGuard: Checking authentication...');
  
  // Check local authentication first
  if (!auth.isAuthenticated()) {
    console.log('AuthGuard: User not authenticated locally');
    return router.parseUrl('/auth/login');
  }

  // NEW: Validate token with backend to check Google token status
  return auth.validateToken().pipe(
    map(response => {
      console.log('AuthGuard: Token validation result:', response);
      
      if (response.isValid) {
        if (response.requiresRefresh) {
          // Token needs refresh but is still valid
          console.log('AuthGuard: Token requires refresh, allowing access');
          auth.refreshToken().subscribe();
        }
        console.log('AuthGuard: User authenticated, allowing access');
        return true;
      } else {
        console.log('AuthGuard: Token invalid, redirecting to login');
        auth.logout();
        return router.parseUrl('/auth/login');
      }
    }),
    catchError(() => {
      console.log('AuthGuard: Error validating token, redirecting to login');
      auth.logout();
      return of(router.parseUrl('/auth/login'));
    })
  );
};
