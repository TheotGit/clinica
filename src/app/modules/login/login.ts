import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  styleUrls: ["./login.css"],
  template: `
  <div class="login-wrapper">
    <header class="login-header">Clínica Dental</header>

    <div class="login-container">
      <div class="login-card">
        <img src="assets/catacody-logo.svg" alt="CataCody" class="login-logo" />
        <h2>Iniciar sesión</h2>

        <form class="login-form" (ngSubmit)="login()">
          <input [(ngModel)]="username" name="username" placeholder="Usuario" required />
          <input [(ngModel)]="password" name="password" type="password" placeholder="Contraseña" required />
          <button type="submit">Entrar</button>
        </form>

        <p *ngIf="error" class="error-msg">{{ error }}</p>
      </div>
    </div>

    <footer class="footer">
    <div>
        <img src="assets/logo.png" alt="Catacody Logo" />
        <p>© 2025 Catacody - Clínica Dental</p>
    </div>
    </footer>
  </div>
  `,
})
export class LoginComponent implements OnInit, OnDestroy {
  username = '';
  password = '';
  error = '';

  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);
  private http = inject(HttpClient);

  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      document.body.classList.add('login-page');

      const token = localStorage.getItem('token');
      if (token) {
        this.router.navigate(['/home']);
      }
    }
  }

  ngOnDestroy() {
    if (isPlatformBrowser(this.platformId)) {
      document.body.classList.remove('login-page');
    }
  }

  login() {
    this.http.post<{ token: string }>(`${environment.apiUrl}/login`, {
      user_name: this.username,
      password: this.password
    }).subscribe({
      next: (res) => {
        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem('token', res.token);
        }
        this.router.navigate(['/home']);
      },
      error: (err) => {
        console.error(err);
        this.error = err.error?.message || 'Error en el inicio de sesión';
      }
    });
  }
}
