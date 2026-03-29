import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface EmpleadoAsistencia {
  id: number;
  nombre: string;
  apellido: string;
}

export interface Asistencia {
  id?: number;
  idEmpleado: number;
  fecha: string;
  estado: EstadoAsistencia;
  observacion?: string;
  creadoEn?: string;
  empleado?: EmpleadoAsistencia;
}

export type EstadoAsistencia = 'PRESENTE' | 'AUSENTE' | 'TARDANZA' | 'PERMISO' | 'FERIADO';

export interface PaginatedAsistenciaResponse {
  data: Asistencia[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
    filtrosAplicados?: any;
  };
}

export interface CreateAsistenciaDto {
  idEmpleado: number;
  estado: EstadoAsistencia;
  observacion?: string;
}

export interface UpdateAsistenciaDto {
  observacion?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AsistenciaService {
  private apiUrl = 'http://localhost:3000/api/asistencia';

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
    estado?: string,
    nombreEmpleado?: string,
    fecha?: string
  ): Observable<PaginatedAsistenciaResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    if (estado && estado.trim() !== '') {
      params = params.set('estado', estado.trim());
    }

    if (nombreEmpleado && nombreEmpleado.trim() !== '') {
      params = params.set('nombreEmpleado', nombreEmpleado.trim());
    }

    if (fecha && fecha !== '') {
      params = params.set('fecha', fecha);
    }

    return this.http.get<PaginatedAsistenciaResponse>(this.apiUrl, {
      headers: this.getHeaders(),
      params
    });
  }

  getById(id: number): Observable<Asistencia> {
    return this.http.get<Asistencia>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(asistencia: CreateAsistenciaDto): Observable<any> {
    return this.http.post(this.apiUrl, asistencia, { headers: this.getHeaders() });
  }

  update(id: number, data: UpdateAsistenciaDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, data, { headers: this.getHeaders() });
  }
}