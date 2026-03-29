import { Routes } from '@angular/router';
import { LoginComponent } from './auth/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { InsumosComponent } from './pages/almacenes/insumos/insumos.component';
import { ProveedoresComponent } from './pages/almacenes/proveedores/proveedores.component';
import { ProductosComponent } from './pages/almacenes/productos/productos.component';
import { ClientesComponent } from './pages/ventas/clientes/clientes.component';
import { PedidosComponent } from './pages/ventas/pedidos/pedidos.component';
import { EmpleadosComponent } from './pages/rrhh/empleados/empleados.component';
import { TiposComponent } from './pages/rrhh/tipos/tipos.component';
import { PermisosComponent } from './pages/rrhh/permisos/permisos.component';
import { ReportesComponent } from './pages/reportes/reportes.component';
import { AsistenciaComponent } from './pages/asistencia/asistencia.component';
import { PlanillaComponent } from './pages/rrhh/planillas/planillas.component';
import { DetalleplanillaComponent } from './pages/rrhh/detalleplanilla/detalleplanilla.component';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'almacenes/insumos', component: InsumosComponent },
  { path: 'almacenes/proveedores', component: ProveedoresComponent },
  { path: 'almacenes/productos', component: ProductosComponent },
  { path: 'ventas/clientes', component: ClientesComponent },
  { path: 'ventas/pedidos', component: PedidosComponent },
  { path: 'rrhh/empleados', component: EmpleadosComponent },
  { path: 'rrhh/tipos', component: TiposComponent },
  { path: 'rrhh/permisos', component: PermisosComponent },
  { path: 'rrhh/asistencia', component: AsistenciaComponent },
  { path: 'rrhh/planilla', component: PlanillaComponent },
  { path: 'rrhh/planilla/:idPlanilla/detalle/:idDetalle', component: DetalleplanillaComponent },
  { path: 'reportes/productos', component: ReportesComponent },
];
