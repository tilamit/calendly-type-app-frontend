// core/guards/auth.guard.ts
import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  console.log('AuthGuard: Checking authentication...');
  console.log('Is authenticated?', auth.isAuthenticated());

  if (auth.isAuthenticated()) {
    console.log('AuthGuard: User authenticated, allowing access');
    return true;
  }

  console.log('AuthGuard: User not authenticated, redirecting to login');
  return router.parseUrl('/auth/login');
};
