import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from '../auth/services/auth.service';

export interface DashboardStats {
  productos?: number;
  insumos?: number;
  pedidos?: number;
  pedidosCompletados?: number;
  pedidosPendientes?: number;
  empleados?: number;
  empleadosActivos?: number;
  permisos?: number;
  permisosCursando?: number;
  reportesGenerados?: number;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  // Obtener estadísticas de productos
  getProductosStats(): Observable<number> {
    return this.http.get<any>(`${this.apiUrl}/productos`, {
      headers: this.getHeaders(),
      params: { limit: '1' }
    }).pipe(
      map(response => response.meta?.total || 0)
    );
  }

  // Obtener estadísticas de insumos
  getInsumosStats(): Observable<number> {
    return this.http.get<any>(`${this.apiUrl}/insumos`, {
      headers: this.getHeaders(),
      params: { limit: '1' }
    }).pipe(
      map(response => response.meta?.total || 0)
    );
  }

  // Obtener estadísticas de pedidos
  getPedidosStats(): Observable<{ total: number; completados: number; pendientes: number }> {
    return this.http.get<any>(`${this.apiUrl}/pedidos`, {
      headers: this.getHeaders(),
      params: { limit: '1000' } // Obtener todos para contar estados
    }).pipe(
      map(response => {
        const pedidos = response.data || [];
        return {
          total: response.meta?.total || 0,
          completados: pedidos.filter((p: any) => p.estado === 'COMPLETADO').length,
          pendientes: pedidos.filter((p: any) => p.estado === 'PENDIENTE').length
        };
      })
    );
  }

  // Obtener estadísticas de empleados
  getEmpleadosStats(): Observable<{ total: number; activos: number }> {
    return this.http.get<any>(`${this.apiUrl}/empleados`, {
      headers: this.getHeaders(),
      params: { limit: '1000' }
    }).pipe(
      map(response => {
        const empleados = response.data || [];
        return {
          total: response.meta?.total || 0,
          activos: empleados.filter((e: any) => e.isActive).length
        };
      })
    );
  }

  // Obtener estadísticas de permisos
  getPermisosStats(): Observable<{ total: number; cursando: number }> {
    return this.http.get<any>(`${this.apiUrl}/permisos`, {
      headers: this.getHeaders(),
      params: { limit: '1000' }
    }).pipe(
      map(response => {
        const permisos = response.data || [];
        return {
          total: response.meta?.total || 0,
          cursando: permisos.filter((p: any) => p.estadoPermiso === 'CURSANDO').length
        };
      })
    );
  }
}