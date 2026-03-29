import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface Proveedor {
  idProveedor?: number;
  nombre: string;
  telefono: number;
  direccion: string;
}

export interface Insumo {
  idInsumo?: number;
  nombre: string;
  disponible: boolean;
  precio: number;
  descripcion: string;
  stock: number;
  proveedor: Proveedor;
}

export interface PaginatedResponse {
  data: Insumo[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
  };
}

export interface CreateInsumoDto {
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
  idProveedor: number;
}

export interface UpdateInsumoDto {
  nombre?: string;
  descripcion?: string;
  precio?: number;
  stock?: number;
  idProveedor?: number;
}

@Injectable({
  providedIn: 'root'
})
export class InsumosService {
  private apiUrl = 'http://localhost:3000/api/insumos';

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

  getById(id: number): Observable<Insumo> {
    return this.http.get<Insumo>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(insumo: CreateInsumoDto): Observable<any> {
    return this.http.post(this.apiUrl, insumo, { headers: this.getHeaders() });
  }

  update(id: number, insumo: UpdateInsumoDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}`, insumo, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
  // En insumos.service.ts
  sacarInsumo(id: number, cantidad: number): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/${id}`, // o la ruta que uses
      { cantidad },
      { headers: this.getHeaders() }
    );
  }
}