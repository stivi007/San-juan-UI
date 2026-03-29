import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from '../auth/services/auth.service';

export interface Proveedor {
  idProveedor?: number;
  nombre: string;
  disponible: boolean;
  telefono: number;
  direccion: string;
  email?: string;
}

export interface PaginatedResponse {
  data: Proveedor[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
  };
}

export interface CreateProveedorDto {
  nombre: string;
  telefono: number;
  direccion: string;
  email?: string;
}

export interface UpdateProveedorDto {
  nombre?: string;
  telefono?: number;
  direccion?: string;
  email?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProveedoresService {
  private apiUrl = 'http://localhost:3000/api/proveedores';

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
    direccion?: string
  ): Observable<PaginatedResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    // Agregar filtro de nombre si existe
    if (nombre && nombre.trim() !== '') {
      params = params.set('nombre', nombre.trim());
    }

    // Agregar filtro de dirección si existe
    if (direccion && direccion.trim() !== '') {
      params = params.set('direccion', direccion.trim());
    }

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  getAllProveedores(): Observable<Proveedor[]> {
    const params = new HttpParams()
      .set('page', '1')
      .set('limit', '1000');

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    }).pipe(
      map(response => response.data)
    );
  }

  getById(id: number): Observable<Proveedor> {
    return this.http.get<Proveedor>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(proveedor: CreateProveedorDto): Observable<any> {
    return this.http.post(this.apiUrl, proveedor, { headers: this.getHeaders() });
  }

  update(id: number, proveedor: UpdateProveedorDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, proveedor, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}