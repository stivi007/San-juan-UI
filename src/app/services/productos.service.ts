import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface Producto {
  idProducto?: number;
  nombre: string;
  disponible: boolean;
  precioUnidad: number;
  descripcion: string;
  stock: number;
}

export interface PaginatedResponse {
  data: Producto[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
  };
}

export interface CreateProductoDto {
  nombre: string;
  descripcion: string;
  precioUnidad: number;
  stock: number;
}

export interface UpdateProductoDto {
  nombre?: string;
  descripcion?: string;
  precioUnidad?: number;
  stock?: number;
}

@Injectable({
  providedIn: 'root'
})
export class ProductosService {
  private apiUrl = 'http://localhost:3000/api/productos';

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
    nivelStock?: string
  ): Observable<PaginatedResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    // Agregar filtro de nombre si existe
    if (nombre && nombre.trim() !== '') {
      params = params.set('nombre', nombre.trim());
    }

    // Agregar filtro de nivel de stock si existe
    if (nivelStock && nivelStock !== '') {
      params = params.set('nivelStock', nivelStock);
    }

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  getById(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(producto: CreateProductoDto): Observable<any> {
    return this.http.post(this.apiUrl, producto, { headers: this.getHeaders() });
  }

  update(id: number, producto: UpdateProductoDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, producto, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}