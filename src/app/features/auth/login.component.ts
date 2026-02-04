import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="login-page">
      <div class="card">
        <h2>Meeting Scheduler</h2>
        <p>Connect with Google to manage your bookings.</p>
        <button (click)="login()">Login with Google</button>
      </div>
    </div>`,
  styles: [`
    .login-page { display: flex; justify-content: center; align-items: center; height: 100vh; background: #f0f2f5; }
    .card { background: white; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); text-align: center; width: 300px; }
    button { background: #4285F4; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; font-size: 1rem; width: 100%; }
    button:hover { background: #357ae8; }
  `]
})
export class LoginComponent {
  constructor(private auth: AuthService) {}
  login(): void { this.auth.initiateGoogleAuth(); }
}
