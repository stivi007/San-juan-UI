import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { PlanillaService, DetallePlanilla } from '../../../services/planillas.service';
import { MenuItem } from '../../../models/menu-item.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-detalleplanilla',
  standalone: true,
  imports: [CommonModule  ],
  templateUrl: './detalleplanilla.component.html',
  styleUrl: './detalleplanilla.component.scss'
})
export class DetalleplanillaComponent implements OnInit {
  
  // ── Usuario y sidebar ─────────────────────────────────────────────────────
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};

  // ── Datos ─────────────────────────────────────────────────────────────────
  detalle: DetallePlanilla | null = null;
  isLoading = false;
  idPlanilla = 0;

  // ── Catálogo de meses ─────────────────────────────────────────────────────
  meses = [
    { value: '1',  label: 'Enero'      },
    { value: '2',  label: 'Febrero'    },
    { value: '3',  label: 'Marzo'      },
    { value: '4',  label: 'Abril'      },
    { value: '5',  label: 'Mayo'       },
    { value: '6',  label: 'Junio'      },
    { value: '7',  label: 'Julio'      },
    { value: '8',  label: 'Agosto'     },
    { value: '9',  label: 'Septiembre' },
    { value: '10', label: 'Octubre'    },
    { value: '11', label: 'Noviembre'  },
    { value: '12', label: 'Diciembre'  },
  ];

  // ── Menú ──────────────────────────────────────────────────────────────────
  allMenuItems: MenuItem[] = [
    {
      label: 'Almacenes',
      icon: 'bi-box-seam',
      roles: ['ALMACENISTA', 'ADMIN'],
      children: [
        { label: 'Insumos',     icon: 'bi-tools',    route: '/almacenes/insumos',     roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Productos',   icon: 'bi-boxes',    route: '/almacenes/productos',   roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Proveedores', icon: 'bi-building', route: '/almacenes/proveedores', roles: ['ALMACENISTA', 'ADMIN'] },
      ]
    },
    {
      label: 'Ventas',
      icon: 'bi-cart-check',
      roles: ['VENTAS', 'ADMIN'],
      children: [
        { label: 'Pedidos',  icon: 'bi-receipt', route: '/ventas/pedidos',  roles: ['VENTAS', 'ADMIN'] },
        { label: 'Clientes', icon: 'bi-people',  route: '/ventas/clientes', roles: ['VENTAS', 'ADMIN'] },
      ]
    },
    {
      label: 'Recursos Humanos',
      icon: 'bi-briefcase',
      roles: ['RRHH', 'ADMIN'],
      children: [
        //{ label: 'Empleados',          icon: 'bi-person-badge',      route: '/rrhh/empleados',  roles: ['RRHH', 'ADMIN'] },
        { label: 'Permisos',           icon: 'bi-file-earmark-text', route: '/rrhh/permisos',   roles: ['RRHH', 'ADMIN'] },
        { label: 'Tipos de Empleados', icon: 'bi-tags',              route: '/rrhh/tipos',      roles: ['RRHH', 'ADMIN'] },
        { label: 'Asistencia',         icon: 'bi-calendar-check',    route: '/rrhh/asistencia', roles: ['RRHH', 'ADMIN'] },
        { label: 'Planillas',          icon: 'bi-cash-stack',        route: '/rrhh/planilla',   roles: ['RRHH', 'ADMIN'] },
      ]
    },
    {
      label: 'Reportes',
      icon: 'bi-graph-up',
      roles: ['ALMACENISTA', 'VENTAS', 'RRHH', 'ADMIN'],
      children: [
        { label: 'Generar Reportes', icon: 'bi-file-pdf', route: '/reportes/productos', roles: ['ALMACENISTA', 'VENTAS', 'RRHH', 'ADMIN'] },
      ]
    }
  ];

  constructor(
    private route:           ActivatedRoute,
    private router:          Router,
    private authService:     AuthService,
    private planillaService: PlanillaService
  ) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });

    const idDetalle  = parseInt(this.route.snapshot.paramMap.get('idDetalle')  || '0');
    this.idPlanilla  = parseInt(this.route.snapshot.paramMap.get('idPlanilla') || '0');

    if (!idDetalle || !this.idPlanilla) {
      Swal.fire({
        icon: 'error',
        title: 'Ruta inválida',
        text: 'No se encontraron los parámetros necesarios',
        confirmButtonColor: '#3b82f6'
      }).then(() => this.volver());
      return;
    }

    this.loadDetalle(idDetalle);
  }

  // ── Carga de datos ────────────────────────────────────────────────────────
  loadDetalle(idDetalle: number) {
    this.isLoading = true;
    this.planillaService.getDetalleById(idDetalle).subscribe({
      next: (data) => {
        this.detalle   = data;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar detalle',
          text: error.error?.message || 'No se pudo cargar el detalle',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  // ── Navegación ────────────────────────────────────────────────────────────
  volver() {
    this.router.navigate(['/rrhh/planilla']);
  }

  // ── Sidebar ───────────────────────────────────────────────────────────────
  filterMenuByRole() {
    if (!this.currentUser) return;
    this.menuItems = this.allMenuItems
      .filter(item => item.roles.includes(this.currentUser!.rol))
      .map(item => ({
        ...item,
        children: item.children?.filter(child => child.roles.includes(this.currentUser!.rol))
      }));
  }

  toggleSidebar() {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    if (this.isSidebarCollapsed) this.expandedMenus = {};
  }

  toggleMenu(menuLabel: string) {
    if (this.isSidebarCollapsed) this.isSidebarCollapsed = false;
    this.expandedMenus[menuLabel] = !this.expandedMenus[menuLabel];
  }

  isMenuExpanded(menuLabel: string): boolean {
    return !!this.expandedMenus[menuLabel];
  }

  navigate(route?: string) {
    if (route) this.router.navigate([route]);
  }

  logout() {
    Swal.fire({
      icon: 'warning',
      title: '¿Cerrar sesión?',
      text: '¿Estás seguro de que deseas salir?',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar'
    }).then(result => {
      if (result.isConfirmed) this.authService.logout();
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  getMesLabel(mes: string): string {
    return this.meses.find(m => m.value === mes?.toString())?.label || mes;
  }

  getEstadoBadgeClass(estado: string): string {
    return estado === 'CERRADA' ? 'badge-cerrada' : 'badge-borrador';
  }

  getEstadoIcon(estado: string): string {
    return estado === 'CERRADA' ? 'bi-lock-fill' : 'bi-pencil-square';
  }
}
