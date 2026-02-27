import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [CommonModule],
  template: `<div class="loading-container"><p>Logging you in...</p></div>`,
  styles: [`.loading-container { display: flex; justify-content: center; align-items: center; height: 100vh; font-size: 1.2rem; color: #555; }`]
})
export class AuthCallbackComponent implements OnInit {
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService
  ) { }

  ngOnInit(): void {
    const code = this.route.snapshot.queryParamMap.get('code');
    if (code !== null) {
      console.log('Authorization code found:', code);

      this.auth.handleCallback(code).subscribe({
        next: (user) => {
          console.log('Login successful for user:', user);
          // MODIFIED: Simply navigate to dashboard on success
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          console.error('Auth callback error:', error);
          // Navigate to login on error
          this.router.navigate(['/auth/login']);
        },
      });
    } else {
      console.error('No authorization code found');
      this.router.navigate(['/auth/login']);
    }
  }
}
