import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/services/auth.service';

export interface EmpleadoDetalle {
  id:       number;
  nombre:   string;
  apellido: string;
  ci:       string;
  sueldo:   number;
  tipo?: {
    nombre: string;
  };
}
export interface DetallePlanilla {
  id:             number;
  idPlanilla:     number;
  idEmpleado:     number;
  salarioBase:    number;
  diasTrabajados: number;
  diasAusente:    number;
  descuentos:     number;
  totalAPagar:    number;
  observacion?:   string;
  empleado?:      EmpleadoDetalle;
  planilla?: {           // ← agregar esto
    id:     number;
    mes:    number;
    anio:   number;
    estado: string;
  };
}

export interface DetallePlanilla {
  id:             number;
  idPlanilla:     number;
  idEmpleado:     number;
  salarioBase:    number;
  diasTrabajados: number;
  diasAusente:    number;
  descuentos:     number;
  totalAPagar:    number;
  observacion?:   string;
  empleado?:      EmpleadoDetalle;
}

export interface Planilla {
  id:              number;
  mes:             number;
  anio:            number;
  estado:          'BORRADOR' | 'CERRADA';
  creadoEn:        string;
  cerradoEn?:      string;
  totalEmpleados?: number;
  totalAPagar?:    number;
  totalDescuentos?: number;
  detalles?:       DetallePlanilla[];
}

export interface PaginatedPlanillaResponse {
  data: Planilla[];
  meta: {
    pagina:       number;
    total:        number;
    ultimaPagina: number;
    limit:        number;
  };
}

export interface CreatePlanillaDto {
  mes:  number;
  anio: number;
}

@Injectable({
  providedIn: 'root'
})
export class PlanillaService {
  private apiUrl = 'http://localhost:3000/api/planillas';

  constructor(
    private http:        HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${token}`
    });
  }

getAll(
  page:            number = 1,
  limit:           number = 10,
  estado?:         string,
  mes?:            number,
  anio?:           number,
  nombreEmpleado?: string
): Observable<PaginatedPlanillaResponse> {
  let params = new HttpParams()
    .set('page',  page.toString())
    .set('limit', limit.toString());

  if (estado)         params = params.set('estado',         estado);
  if (mes)            params = params.set('mes',            mes.toString());
  if (anio)           params = params.set('anio',           anio.toString());
  if (nombreEmpleado) params = params.set('nombreEmpleado', nombreEmpleado);

  return this.http.get<PaginatedPlanillaResponse>(this.apiUrl, {
    headers: this.getHeaders(),
    params
  });
}

  getById(id: number): Observable<Planilla> {
    return this.http.get<Planilla>(`${this.apiUrl}/${id}`, {
      headers: this.getHeaders()
    });
  }

  getDetalleById(id: number): Observable<DetallePlanilla> {
    return this.http.get<DetallePlanilla>(`${this.apiUrl}/detalle/${id}`, {
      headers: this.getHeaders()
    });
  }

  create(dto: CreatePlanillaDto): Observable<Planilla> {
    return this.http.post<Planilla>(this.apiUrl, dto, {
      headers: this.getHeaders()
    });
  }

  cerrar(id: number): Observable<Planilla> {
    return this.http.patch<Planilla>(`${this.apiUrl}/${id}/cerrar`, {}, {
      headers: this.getHeaders()
    });
  }
}