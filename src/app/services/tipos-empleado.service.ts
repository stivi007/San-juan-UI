import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface TipoEmpleado {
  id?: number;
  nombre: string;
  descripcion: string;
  isActive?: boolean;
}

export interface PaginatedResponse {
  data: TipoEmpleado[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
  };
}

export interface CreateTipoEmpleadoDto {
  nombre: string;
  descripcion: string;
}

export interface UpdateTipoEmpleadoDto {
  nombre?: string;
  descripcion?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TiposEmpleadoService {
  private apiUrl = 'http://localhost:3000/api/tipos';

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

  getAll(page: number = 1, limit: number = 10): Observable<PaginatedResponse> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  getAllSimple(): Observable<TipoEmpleado[]> {
    return this.http.get<any>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: new HttpParams().set('limit', '1000')
    }).pipe(
      map((response: any) => response.data || response)
    );
  }

  getById(id: number): Observable<TipoEmpleado> {
    return this.http.get<TipoEmpleado>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(tipo: CreateTipoEmpleadoDto): Observable<any> {
    return this.http.post(this.apiUrl, tipo, { headers: this.getHeaders() });
  }

  update(id: number, tipo: UpdateTipoEmpleadoDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, tipo, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}