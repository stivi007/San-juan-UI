import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface ItemPedido {
  idProducto: number;
  precio: number;
  cantidad: number;
  nombreProducto?: string; // Para mostrar en la UI
}

export interface PedidoItem {
  id: number;
  idProducto: number;
  cantidad: number;
  precio: number;
  nombre: string;
}

export interface Cliente {
  idCliente: number;
  nombre: string;
  telefono: number;
  direccion: string;
}

export interface Pedido {
  idPedido?: number;
  idCliente: number;
  descripcion: string;
  fechaPedido?: string;
  montoTotal?: number;
  totalItems?: number;
  estado?: string;
  extra?: string | null;
  PedidoItems?: PedidoItem[];
  cliente?: Cliente;
  // Para compatibilidad con la lista
  items?: ItemPedido[];
  total?: number;
  fechaCreacion?: string;
}

export interface PaginatedResponse {
  data: Pedido[];
  meta: {
    pagina: number;
    total: number;
    ultimaPagina: number;
  };
}

export interface CreatePedidoDto {
  idCliente: number;
  descripcion: string;
  items: ItemPedido[];
}

export interface UpdateEstadoDto {
  estado: string;
}

@Injectable({
  providedIn: 'root'
})
export class PedidosService {
  private apiUrl = 'http://localhost:3000/api/pedidos';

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
    nombreCliente?: string,
    estado?: string
  ): Observable<PaginatedResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    // Agregar filtro de nombre del cliente si existe
    if (nombreCliente && nombreCliente.trim() !== '') {
      params = params.set('nombreCliente', nombreCliente.trim());
    }

    // Agregar filtro de estado si existe
    if (estado && estado !== '') {
      params = params.set('estado', estado);
    }

    return this.http.get<PaginatedResponse>(this.apiUrl, { 
      headers: this.getHeaders(),
      params: params
    });
  }

  getById(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  create(pedido: CreatePedidoDto): Observable<any> {
    return this.http.post(this.apiUrl, pedido, { headers: this.getHeaders() });
  }

  updateEstado(id: number, estado: UpdateEstadoDto): Observable<any> {
    return this.http.patch(`${this.apiUrl}/cambiar-estado/${id}`, estado, { headers: this.getHeaders() });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}