import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface EmpleadoPermiso {
  id: number;
  nombre: string;
  apellido: string;
  ci: string;
  rol: string;
}

export interface Permiso {
  id?: number;
  titulo: string;
  tipo: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  isActive?: boolean;
  estadoPermiso?: string;
  idEmpleado: number;
  empleado?: EmpleadoPermiso;
}

export interface PaginatedResponse {
  data: Permiso[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
    filtrosAplicados?: any;
  };
}

export interface CreatePermisoDto {
  titulo: string;
  tipo: string;
  descripcion: string;
  fechaInicio: string;
  fechaFin: string;
  idEmpleado: number;
}

export interface UpdatePermisoDto {
  titulo?: string;
  tipo?: string;
  descripcion?: string;
  fechaInicio?: string;
  fechaFin?: string;
  estadoPermiso?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PermisosService {
  private apiUrl = 'http://localhost:3000/api/permisos';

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
    nombreEmpleado?: string,
    fechaInicio?: string,
    fechaFin?: string
  ): Observable<PaginatedResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    // Agregar filtro de nombre del empleado si existe
    if (nombreEmpleado && nombreEmpleado.trim() !== '') {
      params = params.set('nombreEmpleado', nombreEmpleado.trim());
    }

    // Agregar filtro de fecha inicio si existe
    if (fechaInicio && fechaInicio !== '') {
      params = params.set('fechaInicio', fechaInicio);
    }

    // Agregar filtro de fecha fin si existe
    if (fechaFin && fechaFin !== '') {
      params = params.set('fechaFin', fechaFin);
    }

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  getById(id: number): Observable<Permiso> {
    return this.http.get<Permiso>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(permiso: CreatePermisoDto): Observable<any> {
    return this.http.post(this.apiUrl, permiso, { headers: this.getHeaders() });
  }

  update(id: number, permiso: UpdatePermisoDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, permiso, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}