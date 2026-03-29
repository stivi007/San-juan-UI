import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class ReportesService {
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

  getReporteProductos(): Observable<Blob> {
    return this.http.post(  // ← Cambiar de GET a POST
      `${this.apiUrl}/productos-reportes/stock/pdf2`,
      {},  // ← Body vacío
      {
        headers: this.getHeaders(),
        responseType: 'blob'
      }
    );
  }

  getReporteInsumos(): Observable<Blob> {
    return this.http.post(  // ← Cambiar de GET a POST
      `${this.apiUrl}/insumos-reportes/stock/pdf`,
      {},  // ← Body vacío
      {
        headers: this.getHeaders(),
        responseType: 'blob'
      }
    );
  }

  getReportePedidos(): Observable<Blob> {
    return this.http.post(  // ← Cambiar de GET a POST
      `${this.apiUrl}/pedidos-reportes/pdf`,
      {},  // ← Body vacío
      {
        headers: this.getHeaders(),
        responseType: 'blob'
      }
    );
  }

  getReportePermisos(): Observable<Blob> {
    return this.http.post(  // ← Cambiar de GET a POST
      `${this.apiUrl}/permisos-reportes/pdf`,
      {},  // ← Body vacío
      {
        headers: this.getHeaders(),
        responseType: 'blob'
      }
    );
  }

  getReporteAsistencia(filtros?: {
    idEmpleado?: number;
    fechaDesde?: string;
    fechaHasta?: string;
    mes?: number;
    anio?: number;
    estado?: string;
  }): Observable<Blob> {
    return this.http.post(
      `${this.apiUrl}/asistencia-reportes/pdf`,
      filtros || {},
      { headers: this.getHeaders(), responseType: 'blob' }
    );
  }
 
  getReportePlanilla(filtros?: {
    idPlanilla?: number;
    mes?: number;
    anio?: number;
    estado?: string;
  }): Observable<Blob> {
    return this.http.post(
      `${this.apiUrl}/planilla-reportes/pdf`,
      filtros || {},
      { headers: this.getHeaders(), responseType: 'blob' }
    );
  }
}