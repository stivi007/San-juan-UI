import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface TipoEmpleado {
  id?: number;
  nombre: string;
  descripcion?: string;
}

export interface Empleado {
  id?: number;
  nombre: string;
  apellido: string;
  ci: string;
  password?: string;
  rol: string;
  sueldo: number;
  idTipo?: number;
  tipoId?: number;
  fechaIngreso: string;
  isActive: boolean;
  tipo?: TipoEmpleado;
}

export interface PaginatedResponse {
  data: Empleado[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
  };
}

export interface CreateEmpleadoDto {
  nombre: string;
  apellido: string;
  ci: string;
  password: string;
  rol: string;
  sueldo: number;
  tipoId: number;
  fechaIngreso: string;
}

export interface UpdateEmpleadoDto {
  nombre?: string;
  apellido?: string;
  ci?: string;
  password?: string;
  rol?: string;
  sueldo?: number;
  tipoId?: number;
  fechaIngreso?: string;
}

@Injectable({
  providedIn: 'root'
})
export class EmpleadosService {
  private apiUrl = 'http://localhost:3000/api/empleados';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

  getAll(
    page: number = 1, 
    limit: number = 10,
    nombre?: string,
    rol?: string
  ): Observable<PaginatedResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    // Agregar filtro de nombre si existe
    if (nombre && nombre.trim() !== '') {
      params = params.set('nombre', nombre.trim());
    }

    // Agregar filtro de rol si existe
    if (rol && rol !== '') {
      params = params.set('rol', rol);
    }

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  getById(id: number): Observable<Empleado> {
    return this.http.get<Empleado>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(empleado: CreateEmpleadoDto): Observable<any> {
    return this.http.post(this.apiUrl, empleado, { headers: this.getHeaders() });
  }

  update(id: number, empleado: UpdateEmpleadoDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, empleado, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}