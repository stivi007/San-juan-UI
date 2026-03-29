import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService, User } from '../../auth/services/auth.service';
import { DashboardService, DashboardStats } from '../../services/dashboard.service';
import { MenuItem } from '../../models/menu-item.model';
import Swal from 'sweetalert2';

interface StatCard {
  icon: string;
  label: string;
  value: number;
  subtitle: string;
  color: string;
  roles: string[];
}

interface QuickAction {
  icon: string;
  label: string;
  route: string;
  roles: string[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  isLoading = true;

  // Estadísticas
  stats: DashboardStats = {};

  // Todas las tarjetas de estadísticas
  allStatCards: StatCard[] = [
    {
      icon: 'bi-box-seam',
      label: 'PRODUCTOS',
      value: 0,
      subtitle: 'Total en almacén',
      color: '#3b82f6',
      roles: ['ALMACENISTA', 'ADMIN']
    },
    {
      icon: 'bi-tools',
      label: 'INSUMOS',
      value: 0,
      subtitle: 'Total disponibles',
      color: '#8b5cf6',
      roles: ['ALMACENISTA', 'ADMIN']
    },
    {
      icon: 'bi-cart-check',
      label: 'VENTAS HOY',
      value: 0,
      subtitle: 'Pedidos completados',
      color: '#10b981',
      roles: ['VENTAS', 'ADMIN']
    },
    {
      icon: 'bi-people',
      label: 'EMPLEADOS',
      value: 0,
      subtitle: 'Personal activo',
      color: '#f59e0b',
      roles: ['RRHH', 'ADMIN']
    },
    
  ];

  // Tarjetas filtradas por rol
  statCards: StatCard[] = [];

  // Todas las acciones rápidas
  allQuickActions: QuickAction[] = [
    {
      icon: 'bi-plus-circle',
      label: 'Agregar Producto',
      route: '/almacenes/productos',
      roles: ['ALMACENISTA', 'ADMIN']
    },
    {
      icon: 'bi-cart-plus',
      label: 'Nuevo Pedido',
      route: '/ventas/pedidos',
      roles: ['VENTAS', 'ADMIN']
    },
    {
      icon: 'bi-person-plus',
      label: 'Registrar Empleado',
      route: '/rrhh/empleados',
      roles: ['RRHH', 'ADMIN']
    },
    {
      icon: 'bi-bar-chart',
      label: 'Ver Reportes',
      route: '/reportes/productos',
      roles: ['ALMACENISTA', 'VENTAS', 'RRHH', 'ADMIN']
    }
  ];

  // Acciones filtradas por rol
  quickActions: QuickAction[] = [];

  allMenuItems: MenuItem[] = [

    {
      label: 'Almacenes',
      icon: 'bi-box-seam',
      roles: ['ALMACENISTA', 'ADMIN'],
      children: [
        { label: 'Insumos', icon: 'bi-tools', route: '/almacenes/insumos', roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Productos', icon: 'bi-boxes', route: '/almacenes/productos', roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Proveedores', icon: 'bi-building', route: '/almacenes/proveedores', roles: ['ALMACENISTA', 'ADMIN'] }
      ]
    },
    {
      label: 'Ventas',
      icon: 'bi-cart-check',
      roles: ['VENTAS', 'ADMIN'],
      children: [
        { label: 'Pedidos', icon: 'bi-receipt', route: '/ventas/pedidos', roles: ['VENTAS', 'ADMIN'] },
        { label: 'Clientes', icon: 'bi-people', route: '/ventas/clientes', roles: ['VENTAS', 'ADMIN'] }
      ]
    },
    {
      label: 'Recursos Humanos',
      icon: 'bi-briefcase',
      roles: ['RRHH', 'ADMIN'],
      children: [
        // { label: 'Empleados', icon: 'bi-person-badge', route: '/rrhh/empleados', roles: ['RRHH', 'ADMIN'] },
        { label: 'Permisos', icon: 'bi-file-earmark-text', route: '/rrhh/permisos', roles: ['RRHH', 'ADMIN'] },
        { label: 'Tipos de Empleados', icon: 'bi-tags', route: '/rrhh/tipos', roles: ['RRHH', 'ADMIN'] },
        { label: 'Asistencia', icon: 'bi-calendar-check', route: '/rrhh/asistencia', roles: ['RRHH', 'ADMIN'] },
        { label: 'Planillas',          icon: 'bi-cash-stack',        route: '/rrhh/planilla',    roles: ['RRHH', 'ADMIN'] },
      ]
    },
    {
      label: 'Reportes',
      icon: 'bi-graph-up',
      roles: ['ALMACENISTA', 'VENTAS', 'RRHH', 'ADMIN'],
      children: [
        { label: 'Generar Reportes', icon: 'bi-file-pdf', route: '/reportes/productos', roles: ['ALMACENISTA', 'VENTAS', 'RRHH', 'ADMIN'] }
      ]
    }
  ];

  constructor(
    public authService: AuthService,
    private router: Router,
    private dashboardService: DashboardService
  ) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
      this.filterStatCardsByRole();
      this.filterQuickActionsByRole();
      this.loadDashboardData();
    });
  }

  filterMenuByRole() {
    if (!this.currentUser) return;

    this.menuItems = this.allMenuItems
      .filter(item => item.roles.includes(this.currentUser!.rol))
      .map(item => ({
        ...item,
        children: item.children?.filter(child => 
          child.roles.includes(this.currentUser!.rol)
        )
      }));
  }

  filterStatCardsByRole() {
    if (!this.currentUser) {
      this.statCards = [];
      return;
    }

    this.statCards = this.allStatCards.filter(card => 
      card.roles.includes(this.currentUser!.rol)
    );
  }

  filterQuickActionsByRole() {
    if (!this.currentUser) {
      this.quickActions = [];
      return;
    }

    this.quickActions = this.allQuickActions.filter(action => 
      action.roles.includes(this.currentUser!.rol)
    );
  }

  loadDashboardData() {
    if (!this.currentUser) return;

    this.isLoading = true;
    const rol = this.currentUser.rol;

    // ADMIN carga todas las estadísticas
    if (rol === 'ADMIN') {
      this.loadAllStats();
    } 
    // ALMACENISTA carga productos e insumos
    else if (rol === 'ALMACENISTA') {
      this.loadAlmacenistaStats();
    } 
    // VENTAS carga pedidos
    else if (rol === 'VENTAS') {
      this.loadVentasStats();
    } 
    // RRHH carga empleados
    else if (rol === 'RRHH') {
      this.loadRRHHStats();
    }
  }

  loadAllStats() {
    // Productos
    this.dashboardService.getProductosStats().subscribe({
      next: (total) => {
        const card = this.statCards.find(c => c.label === 'PRODUCTOS');
        if (card) card.value = total;
      }
    });

    // Insumos
    this.dashboardService.getInsumosStats().subscribe({
      next: (total) => {
        const card = this.statCards.find(c => c.label === 'INSUMOS');
        if (card) card.value = total;
      }
    });

    // Pedidos
    this.dashboardService.getPedidosStats().subscribe({
      next: (stats) => {
        const card = this.statCards.find(c => c.label === 'VENTAS HOY');
        if (card) card.value = stats.completados;
      }
    });

    // Empleados
    this.dashboardService.getEmpleadosStats().subscribe({
      next: (stats) => {
        const card = this.statCards.find(c => c.label === 'EMPLEADOS');
        if (card) card.value = stats.activos;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  loadAlmacenistaStats() {
    this.dashboardService.getProductosStats().subscribe({
      next: (total) => {
        const card = this.statCards.find(c => c.label === 'PRODUCTOS');
        if (card) card.value = total;
      }
    });

    this.dashboardService.getInsumosStats().subscribe({
      next: (total) => {
        const card = this.statCards.find(c => c.label === 'INSUMOS');
        if (card) card.value = total;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  loadVentasStats() {
    this.dashboardService.getPedidosStats().subscribe({
      next: (stats) => {
        const card = this.statCards.find(c => c.label === 'VENTAS HOY');
        if (card) card.value = stats.completados;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  loadRRHHStats() {
    this.dashboardService.getEmpleadosStats().subscribe({
      next: (stats) => {
        const card = this.statCards.find(c => c.label === 'EMPLEADOS');
        if (card) card.value = stats.activos;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  toggleSidebar() {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    if (this.isSidebarCollapsed) {
      this.expandedMenus = {};
    }
  }

  toggleMenu(menuLabel: string) {
    if (this.isSidebarCollapsed) {
      this.isSidebarCollapsed = false;
    }
    this.expandedMenus[menuLabel] = !this.expandedMenus[menuLabel];
  }

  isMenuExpanded(menuLabel: string): boolean {
    return !!this.expandedMenus[menuLabel];
  }

  navigate(route?: string) {
    if (route) {
      this.router.navigate([route]);
    }
  }

  executeQuickAction(action: QuickAction) {
    this.router.navigate([action.route]);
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
    }).then((result) => {
      if (result.isConfirmed) {
        this.authService.logout();
        // Swal.fire({
        //   icon: 'success',
        //   title: 'Sesión cerrada',
        //   text: 'Has cerrado sesión exitosamente',
        //   timer: 1500,
        //   showConfirmButton: false
        // });
      }
    });
  }
}