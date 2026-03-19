import { Component, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="layout">
      <nav class="sidebar">
        <div class="logo">Calendar Sync</div>
        <ul>
          <li><a routerLink="/dashboard" routerLinkActive="active">Dashboard</a></li>
          <li><a routerLink="/bookings" routerLinkActive="active">Bookings</a></li>
          <li><a routerLink="/calendar" routerLinkActive="active">Calendar</a></li>
        </ul>
        
        <div class="user-section">
          <button class="logout-btn" (click)="logout()">
            <i class="logout-icon"></i> Logout
          </button>
        </div>
      </nav>

      <main class="main-content">
        <router-outlet></router-outlet>
      </main>
    </div>`,
  styles: [`
    .layout { 
      display: flex; 
      height: 100vh; 
    }
    
    .sidebar { 
      width: 250px; 
      background: #2c3e50; 
      color: #ecf0f1; 
      display: flex; 
      flex-direction: column; 
      justify-content: space-between;
    }
    
    .logo { 
      padding: 20px; 
      font-size: 1.2rem; 
      font-weight: bold; 
      background: #34495e; 
      text-align: center;
    }
    
    ul { 
      list-style: none; 
      padding: 0; 
      margin: 0;
      flex: 1;
    }
    
    li a { 
      display: block; 
      padding: 15px 20px; 
      color: #bdc3c7; 
      text-decoration: none; 
      transition: background 0.2s; 
    }
    
    li a:hover, 
    li a.active { 
      background: #3498db; 
      color: #fff; 
    }
    
    .main-content { 
      flex: 1; 
      background: #ecf0f1; 
      overflow-y: auto; 
    }
    
    .user-section {
      padding: 20px;
      border-top: 1px solid #34495e;
      background: #1a252f;
    }
    
    .user-info {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 15px;
    }
    
    .user-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #3498db;
    }
    
    .user-details {
      flex: 1;
      overflow: hidden;
    }
    
    .user-name {
      font-weight: 600;
      color: #fff;
      font-size: 0.9rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .user-email {
      font-size: 0.8rem;
      color: #bdc3c7;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    
    .logout-btn {
      width: 100%;
      padding: 10px 15px;
      background: #e74c3c;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-size: 0.9rem;
      transition: background-color 0.2s;
    }
    
    .logout-btn:hover {
      background: #c0392b;
    }
    
    .logout-icon {
      font-size: 1rem;
    }
  `]
})
export class LayoutComponent implements OnInit {
  currentUser: any = null;

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {}

  logout(): void {
    alert("Logging out...");
    // Clear localStorage items
    localStorage.removeItem('auth_token');
    localStorage.removeItem('current_user');

    this.reloadPage()

    // Redirect to login page
    this.router.navigate(['/auth/login']);
  }

  // Reload
  reloadPage(): void {
    window.location.reload();
  }
}
