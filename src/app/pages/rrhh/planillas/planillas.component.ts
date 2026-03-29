import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { PlanillaService, Planilla, CreatePlanillaDto } from '../../../services/planillas.service';
import { MenuItem } from '../../../models/menu-item.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-planilla',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './planillas.component.html',
  styleUrl: './planillas.component.scss'
})
export class PlanillaComponent implements OnInit {

  // ── Usuario y sidebar ─────────────────────────────────────────────────────
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};

  // ── Datos ─────────────────────────────────────────────────────────────────
  planillas: Planilla[] = [];
  isLoading = false;
  Math = Math;

  // ── Paginación ────────────────────────────────────────────────────────────
  currentPage  = 1;
  itemsPerPage = 10;
  totalItems   = 0;
  totalPages   = 0;

  // ── Filtros ───────────────────────────────────────────────────────────────
  searchEmpleado = '';
  mesFilter      = '';
  anioFilter     = '';
  estadoFilter   = '';

  // ── Modal crear planilla ──────────────────────────────────────────────────
  showModal    = false;
  planillaForm: FormGroup;
  isSubmitting = false;

  // ── Modal ver detalle ─────────────────────────────────────────────────────
  showDetailModal  = false;
  selectedPlanilla: Planilla | null = null;

  // ── Modal cerrar planilla ─────────────────────────────────────────────────
  showCerrarModal  = false;
  planillaCerrando: Planilla | null = null;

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
    private authService:     AuthService,
    private router:          Router,
    private planillaService: PlanillaService,
    private fb:              FormBuilder
  ) {
    this.planillaForm = this.fb.group({
      mes:  ['', Validators.required],
      anio: ['', [Validators.required, Validators.min(2020)]]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadPlanillas();
  }

  // ── Carga de datos ────────────────────────────────────────────────────────
  loadPlanillas() {
    this.isLoading = true;
    this.planillaService.getAll(
      this.currentPage,
      this.itemsPerPage,
      this.estadoFilter    || undefined,
      this.mesFilter       ? parseInt(this.mesFilter)  : undefined,
      this.anioFilter      ? parseInt(this.anioFilter) : undefined,
      this.searchEmpleado  || undefined
    ).subscribe({
      next: (response) => {
        this.planillas   = response.data || [];
        this.totalItems  = response.meta?.total        || 0;
        this.totalPages  = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina       || 1;
        this.isLoading   = false;

        if ((this.searchEmpleado || this.mesFilter || this.anioFilter || this.estadoFilter) && this.planillas.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron planillas con los filtros aplicados',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar planillas:', error);
        this.isLoading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar planillas',
          text: error.error?.message || 'Ocurrió un error al cargar las planillas',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then(result => {
          if (result.isConfirmed) this.loadPlanillas();
        });
      }
    });
  }

  // ── Filtros ───────────────────────────────────────────────────────────────
  applyFilters() {
    this.currentPage = 1;
    this.loadPlanillas();
  }

  clearFilters() {
    this.searchEmpleado = '';
    this.mesFilter      = '';
    this.anioFilter     = '';
    this.estadoFilter   = '';
    this.currentPage    = 1;
    this.loadPlanillas();
  }

  onSearchKeyup(event: KeyboardEvent) {
    if (event.key === 'Enter') this.applyFilters();
  }

  // ── Modal crear planilla ──────────────────────────────────────────────────
  addPlanilla() {
    this.showModal = true;
    this.planillaForm.reset();
  }

  closeModal() {
    this.showModal = false;
    this.planillaForm.reset();
  }

  onSubmit() {
    if (this.planillaForm.invalid) {
      Object.keys(this.planillaForm.controls).forEach(key =>
        this.planillaForm.get(key)?.markAsTouched()
      );
      Swal.fire({
        icon: 'warning',
        title: 'Formulario incompleto',
        text: 'Por favor completa todos los campos requeridos',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    this.isSubmitting = true;
    const formValue = this.planillaForm.value;

    const dto: CreatePlanillaDto = {
      mes:  parseInt(formValue.mes),
      anio: parseInt(formValue.anio)
    };

    this.planillaService.create(dto).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.closeModal();
        Swal.fire({
          icon: 'success',
          title: '¡Planilla generada!',
          text: `La planilla de ${this.getMesLabel(formValue.mes)} ${formValue.anio} fue creada exitosamente`,
          timer: 2500,
          showConfirmButton: false
        });
        this.loadPlanillas();
      },
      error: (error) => {
        this.isSubmitting = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al generar planilla',
          text: error.error?.message || 'Ocurrió un error al generar la planilla',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  // ── Modal ver detalle de planilla ─────────────────────────────────────────
  viewPlanilla(planilla: Planilla) {
    this.planillaService.getById(planilla.id).subscribe({
      next: (data) => {
        this.selectedPlanilla = data;
        this.showDetailModal  = true;
      },
      error: (error) => {
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar detalles',
          text: error.error?.message || 'No se pudieron cargar los detalles',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  closeDetailModal() {
    this.showDetailModal  = false;
    this.selectedPlanilla = null;
  }

  // ── Navegar a detalle individual de empleado ──────────────────────────────
  verDetalle(idDetalle: number, idPlanilla: number) {
    this.closeDetailModal();
    this.router.navigate(['/rrhh/planilla', idPlanilla, 'detalle', idDetalle]);
  }

  // ── Modal cerrar planilla ─────────────────────────────────────────────────
  confirmarCerrar(planilla: Planilla) {
    this.planillaCerrando = planilla;
    this.showCerrarModal  = true;
  }

  closeCerrarModal() {
    this.showCerrarModal  = false;
    this.planillaCerrando = null;
  }

  cerrarPlanilla() {
    if (!this.planillaCerrando?.id) return;

    this.isSubmitting = true;
    this.planillaService.cerrar(this.planillaCerrando.id).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.closeCerrarModal();
        Swal.fire({
          icon: 'success',
          title: '¡Planilla cerrada!',
          text: 'La planilla quedó registrada como histórico',
          timer: 2000,
          showConfirmButton: false
        });
        this.loadPlanillas();
      },
      error: (error) => {
        this.isSubmitting = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al cerrar planilla',
          text: error.error?.message || 'Ocurrió un error al cerrar la planilla',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  // ── Paginación ────────────────────────────────────────────────────────────
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadPlanillas();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  nextPage()     { if (this.currentPage < this.totalPages) this.changePage(this.currentPage + 1); }
  previousPage() { if (this.currentPage > 1)               this.changePage(this.currentPage - 1); }

  changeItemsPerPage(event: Event) {
    this.itemsPerPage = parseInt((event.target as HTMLSelectElement).value);
    this.currentPage  = 1;
    this.loadPlanillas();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    if (this.totalPages <= 5) {
      for (let i = 1; i <= this.totalPages; i++) pages.push(i);
    } else if (this.currentPage <= 3) {
      pages.push(1, 2, 3, 4, -1, this.totalPages);
    } else if (this.currentPage >= this.totalPages - 2) {
      pages.push(1, -1, this.totalPages - 3, this.totalPages - 2, this.totalPages - 1, this.totalPages);
    } else {
      pages.push(1, -1, this.currentPage - 1, this.currentPage, this.currentPage + 1, -1, this.totalPages);
    }
    return pages;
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