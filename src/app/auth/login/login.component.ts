import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../auth/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  ci: string = '';
  password: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit() {
    if (!this.ci || !this.password) {
      this.errorMessage = 'Por favor completa todos los campos';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.login(this.ci, this.password).subscribe({
      next: (response:any) => {
        console.log('Login exitoso:', response);
        
        // Guarda el token si el backend lo envía
        if (response.token) {
          this.authService.saveToken(response.token);
        }
        
        // Redirige al dashboard
        this.router.navigate(['/dashboard']);
        this.isLoading = false;
      },
      error: (error:any) => {
        console.error('Error en login:', error);
        this.errorMessage = error.error?.message || 'Credenciales incorrectas';
        this.isLoading = false;
      }
    });
  }
}