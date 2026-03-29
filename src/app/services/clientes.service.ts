import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface Cliente {
  idCliente?: number;
  nombre: string;
  telefono: number;
  direccion: string;
  activo: boolean;
}

export interface PaginatedResponse {
  data: Cliente[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
  };
}

export interface CreateClienteDto {
  nombre: string;
  telefono: number;
  direccion: string;
}

export interface UpdateClienteDto {
  nombre?: string;
  telefono?: number;
  direccion?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ClientesService {
  private apiUrl = 'http://localhost:3000/api/clientes';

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
    nombre?: string
  ): Observable<PaginatedResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    // Agregar filtro de nombre si existe
    if (nombre && nombre.trim() !== '') {
      params = params.set('nombre', nombre.trim());
    }

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  getById(id: number): Observable<Cliente> {
    return this.http.get<Cliente>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(cliente: CreateClienteDto): Observable<any> {
    return this.http.post(this.apiUrl, cliente, { headers: this.getHeaders() });
  }

  update(id: number, cliente: UpdateClienteDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, cliente, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}