import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';

export interface User {
  id: number;
  nombre: string;
  apellido: string;
  ci: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  fecha_contratacion?: string;
  rol: string;
  tipo_empleado?: {
    id: number;
    nombre: string;
  };
  token?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/empleados/auth';
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {
    // Cargar usuario del localStorage al iniciar
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
      this.currentUserSubject.next(JSON.parse(savedUser));
    }
  }

  login(ci: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, { ci, password }).pipe(
      tap((response: any) => {
        console.log('Respuesta del login:', response);
        
        if (response.token) {
          this.saveToken(response.token);
        }
        
        // Guardar usuario completo con todos los datos
        const user: User = {
          id: response.id,
          nombre: response.nombre,
          apellido: response.apellido,
          ci: response.ci,
          email: response.email,
          telefono: response.telefono,
          direccion: response.direccion,
          fecha_contratacion: response.fecha_contratacion,
          rol: response.tipo_empleado?.nombre || response.rol,
          tipo_empleado: response.tipo_empleado
        };
        
        this.currentUserSubject.next(user);
        localStorage.setItem('currentUser', JSON.stringify(user));
      })
    );
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  saveToken(token: string) {
    localStorage.setItem('token', token);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getUserRole(): string | null {
    const user = this.getCurrentUser();
    return user ? user.rol : null;
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }

  hasRole(roles: string[]): boolean {
    const userRole = this.getUserRole();
    return userRole ? roles.includes(userRole) : false;
  }
}