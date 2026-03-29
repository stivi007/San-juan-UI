import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AuthService, User } from '../../auth/services/auth.service';
import { ReportesService } from '../../services/reportes.service';
import { MenuItem } from '../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

interface TipoReporte {
  id: string;
  titulo: string;
  descripcion: string;
  icon: string;
  detalle?: string;
  color: string;
  roles: string[];
  tieneFiltros?: boolean;
}

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule, SweetAlert2Module],
  templateUrl: './reportes.component.html',
  styleUrl: './reportes.component.scss'
})
export class ReportesComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};

  showPdfModal = false;
  pdfSrc: SafeResourceUrl | null = null;
  pdfBlob: Blob | null = null;
  isGeneratingPdf = false;
  currentReportTitle = '';
  currentReportType = '';
  currentDate = new Date();

  showFiltrosModal = false;
  filtrosReporte: any = {};
  reportePendiente = '';

  meses = [
    { value: 1,  label: 'Enero'      },
    { value: 2,  label: 'Febrero'    },
    { value: 3,  label: 'Marzo'      },
    { value: 4,  label: 'Abril'      },
    { value: 5,  label: 'Mayo'       },
    { value: 6,  label: 'Junio'      },
    { value: 7,  label: 'Julio'      },
    { value: 8,  label: 'Agosto'     },
    { value: 9,  label: 'Septiembre' },
    { value: 10, label: 'Octubre'    },
    { value: 11, label: 'Noviembre'  },
    { value: 12, label: 'Diciembre'  },
  ];

  allReportes: TipoReporte[] = [
    { id: 'productos', titulo: 'Reporte de Productos', descripcion: 'Stock de Productos',     icon: 'bi-box-seam',         detalle: 'Inventario completo con precios',       color: '#3b82f6', roles: ['ALMACENISTA', 'ADMIN'] },
    { id: 'insumos',   titulo: 'Reporte de Insumos',   descripcion: 'Stock de Insumos',       icon: 'bi-tools',            detalle: 'Insumos disponibles y proveedores',     color: '#8b5cf6', roles: ['ALMACENISTA', 'ADMIN'] },
    { id: 'pedidos',   titulo: 'Reporte de Ventas',    descripcion: 'Pedidos y Órdenes',      icon: 'bi-cart-check',       detalle: 'Historial de pedidos y clientes',       color: '#10b981', roles: ['VENTAS', 'ADMIN'] },
    { id: 'permisos',  titulo: 'Reporte de Permisos',  descripcion: 'Gestión de RRHH',        icon: 'bi-file-earmark-text',detalle: 'Permisos de empleados',                 color: '#f59e0b', roles: ['RRHH', 'ADMIN'] },
    { id: 'asistencia',titulo: 'Reporte de Asistencia',descripcion: 'Control de Asistencia',  icon: 'bi-calendar-check',   detalle: 'Asistencias, ausencias y tardanzas',    color: '#06b6d4', roles: ['RRHH', 'ADMIN'], tieneFiltros: true },
    { id: 'planilla',  titulo: 'Reporte de Planillas', descripcion: 'Planillas de Pago',      icon: 'bi-cash-stack',       detalle: 'Sueldos, descuentos y totales',         color: '#16a34a', roles: ['RRHH', 'ADMIN'], tieneFiltros: true },
  ];

  tiposReportes: TipoReporte[] = [];

  allMenuItems: MenuItem[] = [
    {
      label: 'Almacenes', icon: 'bi-box-seam', roles: ['ALMACENISTA', 'ADMIN'],
      children: [
        { label: 'Insumos',     icon: 'bi-tools',    route: '/almacenes/insumos',     roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Productos',   icon: 'bi-boxes',    route: '/almacenes/productos',   roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Proveedores', icon: 'bi-building', route: '/almacenes/proveedores', roles: ['ALMACENISTA', 'ADMIN'] }
      ]
    },
    {
      label: 'Ventas', icon: 'bi-cart-check', roles: ['VENTAS', 'ADMIN'],
      children: [
        { label: 'Pedidos',  icon: 'bi-receipt', route: '/ventas/pedidos',  roles: ['VENTAS', 'ADMIN'] },
        { label: 'Clientes', icon: 'bi-people',  route: '/ventas/clientes', roles: ['VENTAS', 'ADMIN'] }
      ]
    },
    {
      label: 'Recursos Humanos', icon: 'bi-briefcase', roles: ['RRHH', 'ADMIN'],
      children: [
        //{ label: 'Empleados',          icon: 'bi-person-badge',      route: '/rrhh/empleados',  roles: ['RRHH', 'ADMIN'] },
        { label: 'Permisos',           icon: 'bi-file-earmark-text', route: '/rrhh/permisos',   roles: ['RRHH', 'ADMIN'] },
        { label: 'Tipos de Empleados', icon: 'bi-tags',              route: '/rrhh/tipos',      roles: ['RRHH', 'ADMIN'] },
        { label: 'Asistencia',         icon: 'bi-calendar-check',    route: '/rrhh/asistencia', roles: ['RRHH', 'ADMIN'] },
        { label: 'Planillas',          icon: 'bi-cash-stack',        route: '/rrhh/planilla',   roles: ['RRHH', 'ADMIN'] },
      ]
    },
    {
      label: 'Reportes', icon: 'bi-graph-up', roles: ['ALMACENISTA', 'VENTAS', 'RRHH', 'ADMIN'],
      children: [
        { label: 'Generar Reportes', icon: 'bi-file-pdf', route: '/reportes', roles: ['ALMACENISTA', 'VENTAS', 'RRHH', 'ADMIN'] }
      ]
    }
  ];

  constructor(
    public authService: AuthService,
    private router: Router,
    private reportesService: ReportesService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
      this.filterReportesByRole();
    });
  }

  filterMenuByRole() {
    if (!this.currentUser) return;
    this.menuItems = this.allMenuItems
      .filter(item => item.roles.includes(this.currentUser!.rol))
      .map(item => ({ ...item, children: item.children?.filter(child => child.roles.includes(this.currentUser!.rol)) }));
  }

  filterReportesByRole() {
    if (!this.currentUser) { this.tiposReportes = []; return; }
    this.tiposReportes = this.allReportes.filter(r => r.roles.includes(this.currentUser!.rol));
  }

  generarReporte(tipo: string) {
    const reporte = this.tiposReportes.find(r => r.id === tipo);
    if (!reporte) return;
    if (reporte.tieneFiltros) {
      this.reportePendiente = tipo;
      this.filtrosReporte   = {};
      this.showFiltrosModal = true;
      return;
    }
    this.ejecutarReporte(tipo, {});
  }

  aplicarFiltros() {
    this.showFiltrosModal = false;
    this.ejecutarReporte(this.reportePendiente, this.filtrosReporte);
  }

  saltarFiltros() {
    this.showFiltrosModal = false;
    this.ejecutarReporte(this.reportePendiente, {});
  }

  closeFiltrosModal() {
    this.showFiltrosModal = false;
    this.filtrosReporte   = {};
    this.reportePendiente = '';
  }

  private ejecutarReporte(tipo: string, filtros: any) {
    const reporte = this.allReportes.find(r => r.id === tipo);
    if (!reporte) return;

    this.currentReportTitle = reporte.titulo;
    this.currentReportType  = tipo;
    this.isGeneratingPdf    = true;
    this.showPdfModal       = true;
    this.pdfSrc             = null;
    this.pdfBlob            = null;
    this.currentDate        = new Date();

    const filtrosLimpios = Object.fromEntries(
      Object.entries(filtros).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
    );

    let observable: any;
    switch (tipo) {
      case 'productos':  observable = this.reportesService.getReporteProductos(); break;
      case 'insumos':    observable = this.reportesService.getReporteInsumos(); break;
      case 'pedidos':    observable = this.reportesService.getReportePedidos(); break;
      case 'permisos':   observable = this.reportesService.getReportePermisos(); break;
      case 'asistencia': observable = this.reportesService.getReporteAsistencia(filtrosLimpios); break;
      case 'planilla':   observable = this.reportesService.getReportePlanilla(filtrosLimpios); break;
      default: this.closePdfModal(); return;
    }

    observable.subscribe({
      next: (blob: Blob) => {
        this.pdfBlob = blob;
        const url = URL.createObjectURL(blob);
        this.pdfSrc = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        this.isGeneratingPdf = false;
      },
      error: (error: any) => {
        console.error('Error al generar reporte:', error);
        this.isGeneratingPdf = false;
        this.closePdfModal();
        Swal.fire({ icon: 'error', title: 'Error al generar reporte', text: error.error?.message || 'Ocurrió un error', confirmButtonColor: '#3b82f6' });
      }
    });
  }

  descargarPdf() {
    if (!this.pdfBlob) return;
    const url  = window.URL.createObjectURL(this.pdfBlob);
    const link = document.createElement('a');
    link.href  = url;
    link.download = `Reporte_${this.currentReportType}_${new Date().toISOString().split('T')[0]}.pdf`;
    link.click();
    window.URL.revokeObjectURL(url);
    Swal.fire({ icon: 'success', title: 'Descarga iniciada', timer: 1500, showConfirmButton: false });
  }

  imprimirPdf() {
    if (!this.pdfBlob) return;
    const url    = window.URL.createObjectURL(this.pdfBlob);
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = url;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow?.print();
      setTimeout(() => { document.body.removeChild(iframe); window.URL.revokeObjectURL(url); }, 100);
    };
  }

  regenerarReporte() {
    const tipo = this.currentReportType;
    this.closePdfModal();
    setTimeout(() => this.generarReporte(tipo), 100);
  }

  closePdfModal() {
    this.showPdfModal = false;
    if (this.pdfSrc) {
      const url = (this.pdfSrc as any).changingThisBreaksApplicationSecurity;
      if (url) URL.revokeObjectURL(url);
    }
    this.pdfSrc = null; this.pdfBlob = null;
    this.isGeneratingPdf = false;
    this.currentReportTitle = ''; this.currentReportType = '';
  }

  toggleSidebar() {
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
    if (this.isSidebarCollapsed) this.expandedMenus = {};
  }

  toggleMenu(menuLabel: string) {
    if (this.isSidebarCollapsed) this.isSidebarCollapsed = false;
    this.expandedMenus[menuLabel] = !this.expandedMenus[menuLabel];
  }

  isMenuExpanded(menuLabel: string): boolean { return !!this.expandedMenus[menuLabel]; }

  navigate(route?: string) { if (route) this.router.navigate([route]); }

  logout() {
    Swal.fire({
      icon: 'warning', title: '¿Cerrar sesión?', text: '¿Estás seguro de que deseas salir?',
      showCancelButton: true, confirmButtonColor: '#ef4444', cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, salir', cancelButtonText: 'Cancelar'
    }).then(result => { if (result.isConfirmed) this.authService.logout(); });
  }
}