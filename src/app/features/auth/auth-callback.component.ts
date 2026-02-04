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
  ) {}

  ngOnInit(): void {
    const code = this.route.snapshot.queryParamMap.get('code');
    if (code !== null) {
      console.log('Authorization code found:', code);

      this.auth.handleCallback(code).subscribe({
        next: () => {
          //Navigate first, then trigger refresh
          this.router.navigate(['/dashboard']).then(() => {
            //Refresh the dashboard component after navigation
            setTimeout(() => {
              this.reloadPage();
            }, 100);
          });
        },
        error: () => {
          //Navigate first, then trigger refresh
          this.router.navigate(['/auth/login']).then(() => {
            //Refresh the dashboard component after navigation
            setTimeout(() => {
              this.reloadPage();
            }, 100);
          });
        },
      });
    } else {
      this.router.navigate(['/auth/login']);
    }
  }

  //Reload
  reloadPage(): void {
    window.location.reload();
  }
}
