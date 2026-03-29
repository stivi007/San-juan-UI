import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../auth/services/auth.service';
import { AsistenciaService, Asistencia, CreateAsistenciaDto, UpdateAsistenciaDto } from '../../services/asistencia.service';
import { EmpleadosService, Empleado } from '../../services/empleados.service';
import { MenuItem } from '../../models/menu-item.model';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-asistencia',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './asistencia.component.html',
  styleUrl: './asistencia.component.scss'
})
export class AsistenciaComponent implements OnInit {

  // ── Usuario y sidebar ─────────────────────────────────────────────────────
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};

  // ── Datos ─────────────────────────────────────────────────────────────────
  asistencias: Asistencia[] = [];
  isLoading = false;
  today = new Date();
  Math = Math;

  // ── Paginación ────────────────────────────────────────────────────────────
  currentPage = 1;
  itemsPerPage = 10;
  totalItems = 0;
  totalPages = 0;

  // ── Filtros ───────────────────────────────────────────────────────────────
  searchEmpleado = '';
  estadoFilter = '';
  fechaFilter = '';

  // ── Modal registrar asistencia ────────────────────────────────────────────
  showModal = false;
  asistenciaForm: FormGroup;
  isSubmitting = false;

  // ── Autocomplete empleados ────────────────────────────────────────────────
  empleados: Empleado[] = [];
  filteredEmpleados: Empleado[] = [];
  showEmpleadosDropdown = false;
  selectedEmpleado: Empleado | null = null;

  // ── Modal ver detalle ─────────────────────────────────────────────────────
  showDetailModal = false;
  selectedAsistencia: Asistencia | null = null;

  // ── Modal editar observación ──────────────────────────────────────────────
  showEditModal = false;
  editForm: FormGroup;
  asistenciaEditing: Asistencia | null = null;

  // ── Estados de asistencia ─────────────────────────────────────────────────
  estadosAsistencia = [
    { value: 'PRESENTE',  label: 'Presente'  },
    { value: 'AUSENTE',   label: 'Ausente'   },
    { value: 'TARDANZA',  label: 'Tardanza'  },
    { value: 'PERMISO',   label: 'Permiso'   },
    { value: 'FERIADO',   label: 'Feriado'   },
  ];

  // ── Menú ──────────────────────────────────────────────────────────────────
  allMenuItems: MenuItem[] = [
    {
      label: 'Almacenes',
      icon: 'bi-box-seam',
      roles: ['ALMACENISTA', 'ADMIN'],
      children: [
        { label: 'Insumos',      icon: 'bi-tools',    route: '/almacenes/insumos',      roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Productos',    icon: 'bi-boxes',    route: '/almacenes/productos',    roles: ['ALMACENISTA', 'ADMIN'] },
        { label: 'Proveedores',  icon: 'bi-building', route: '/almacenes/proveedores',  roles: ['ALMACENISTA', 'ADMIN'] },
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
        //{ label: 'Empleados',          icon: 'bi-person-badge',      route: '/rrhh/empleados',   roles: ['RRHH', 'ADMIN'] },
        { label: 'Permisos',           icon: 'bi-file-earmark-text', route: '/rrhh/permisos',    roles: ['RRHH', 'ADMIN'] },
        { label: 'Tipos de Empleados', icon: 'bi-tags',              route: '/rrhh/tipos',       roles: ['RRHH', 'ADMIN'] },
        { label: 'Asistencia',         icon: 'bi-calendar-check',    route: '/rrhh/asistencia',  roles: ['RRHH', 'ADMIN'] },
        { label: 'Planillas',          icon: 'bi-cash-stack',        route: '/rrhh/planilla',    roles: ['RRHH', 'ADMIN'] },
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
    private authService: AuthService,
    private router: Router,
    private asistenciaService: AsistenciaService,
    private empleadosService: EmpleadosService,
    private fb: FormBuilder
  ) {
    this.asistenciaForm = this.fb.group({
      empleadoSearch: ['', Validators.required],
      idEmpleado:     ['', Validators.required],
      estado:         ['', Validators.required],
      observacion:    [''],
    });

    this.editForm = this.fb.group({
      observacion: [''],
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadAsistencias();
    this.loadEmpleados();
  }

  // ── Carga de datos ────────────────────────────────────────────────────────
  loadEmpleados() {
    this.empleadosService.getAll(1, 1000).subscribe({
      next: (response) => {
        this.empleados = response.data.filter((e: any) => e.isActive);
        this.filteredEmpleados = this.empleados;
      },
      error: (error) => console.error('Error al cargar empleados:', error)
    });
  }

  loadAsistencias() {
    this.isLoading = true;
    this.asistenciaService.getAll(
      this.currentPage,
      this.itemsPerPage,
      this.estadoFilter,
      this.searchEmpleado,
      this.fechaFilter
    ).subscribe({
      next: (response) => {
        this.asistencias  = response.data || [];
        this.totalItems   = response.meta?.total || 0;
        this.totalPages   = response.meta?.ultimaPagina || 1;
        this.currentPage  = response.meta?.pagina || 1;
        this.isLoading    = false;

        if ((this.estadoFilter || this.searchEmpleado || this.fechaFilter) && this.asistencias.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron registros con los filtros aplicados',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar asistencias:', error);
        this.isLoading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar asistencias',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los registros',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then(result => {
          if (result.isConfirmed) this.loadAsistencias();
        });
      }
    });
  }

  // ── Filtros ───────────────────────────────────────────────────────────────
  applyFilters() {
    this.currentPage = 1;
    this.loadAsistencias();
  }

  clearFilters() {
    this.searchEmpleado = '';
    this.estadoFilter   = '';
    this.fechaFilter    = '';
    this.currentPage    = 1;
    this.loadAsistencias();
  }

  onSearchKeyup(event: KeyboardEvent) {
    if (event.key === 'Enter') this.applyFilters();
  }

  // ── Autocomplete empleados ────────────────────────────────────────────────
  onEmpleadoSearch(event: Event) {
    const term = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredEmpleados = term === ''
      ? this.empleados
      : this.empleados.filter(e =>
          e.nombre.toLowerCase().includes(term) ||
          e.apellido.toLowerCase().includes(term) ||
          e.ci.toLowerCase().includes(term)
        );
    this.showEmpleadosDropdown = true;
  }

  onEmpleadoFocus() {
    this.showEmpleadosDropdown = true;
  }

  selectEmpleado(empleado: Empleado) {
    this.selectedEmpleado = empleado;
    this.asistenciaForm.patchValue({
      empleadoSearch: `${empleado.nombre} ${empleado.apellido}`,
      idEmpleado: empleado.id
    });
    this.showEmpleadosDropdown = false;
  }

  // ── Modal registrar asistencia ────────────────────────────────────────────
  addAsistencia() {
    this.showModal = true;
    this.asistenciaForm.reset();
    this.selectedEmpleado = null;
  }

  closeModal() {
    this.showModal = false;
    this.asistenciaForm.reset();
    this.selectedEmpleado = null;
    this.showEmpleadosDropdown = false;
  }

  onSubmit() {
    if (this.asistenciaForm.invalid) {
      Object.keys(this.asistenciaForm.controls).forEach(key =>
        this.asistenciaForm.get(key)?.markAsTouched()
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
    const formValue = this.asistenciaForm.value;

    const dto: CreateAsistenciaDto = {
      idEmpleado:  parseInt(formValue.idEmpleado),
      estado:      formValue.estado,
      observacion: formValue.observacion || undefined,
    };

    this.asistenciaService.create(dto).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.closeModal();
        Swal.fire({
          icon: 'success',
          title: '¡Asistencia registrada!',
          text: 'El registro de asistencia fue creado exitosamente',
          timer: 2000,
          showConfirmButton: false
        });
        this.loadAsistencias();
      },
      error: (error) => {
        this.isSubmitting = false;
        const msg = error.error?.message || 'Ocurrió un error al registrar la asistencia';
        Swal.fire({
          icon: 'error',
          title: 'Error al registrar',
          text: msg,
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  // ── Modal ver detalle ─────────────────────────────────────────────────────
  viewAsistencia(asistencia: Asistencia) {
    if (!asistencia.id) return;
    this.asistenciaService.getById(asistencia.id).subscribe({
      next: (data) => {
        this.selectedAsistencia = data;
        this.showDetailModal = true;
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
    this.showDetailModal = false;
    this.selectedAsistencia = null;
  }

  // ── Modal editar observación ──────────────────────────────────────────────
  editObservacion(asistencia: Asistencia) {
    this.asistenciaEditing = asistencia;
    this.editForm.patchValue({ observacion: asistencia.observacion || '' });
    this.showEditModal = true;
  }

  closeEditModal() {
    this.showEditModal = false;
    this.editForm.reset();
    this.asistenciaEditing = null;
  }

  onSubmitEdit() {
    if (!this.asistenciaEditing?.id) return;

    this.isSubmitting = true;
    const dto: UpdateAsistenciaDto = {
      observacion: this.editForm.value.observacion || undefined,
    };

    this.asistenciaService.update(this.asistenciaEditing.id, dto).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.closeEditModal();
        Swal.fire({
          icon: 'success',
          title: '¡Observación actualizada!',
          text: 'La observación fue guardada exitosamente',
          timer: 2000,
          showConfirmButton: false
        });
        this.loadAsistencias();
      },
      error: (error) => {
        this.isSubmitting = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al actualizar',
          text: error.error?.message || 'Ocurrió un error al guardar la observación',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  // ── Paginación ────────────────────────────────────────────────────────────
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadAsistencias();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  nextPage()     { if (this.currentPage < this.totalPages) this.changePage(this.currentPage + 1); }
  previousPage() { if (this.currentPage > 1)               this.changePage(this.currentPage - 1); }

  changeItemsPerPage(event: Event) {
    this.itemsPerPage = parseInt((event.target as HTMLSelectElement).value);
    this.currentPage  = 1;
    this.loadAsistencias();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const max = 5;

    if (this.totalPages <= max) {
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

  // ── Helpers de estado ─────────────────────────────────────────────────────
  getEstadoBadgeClass(estado: string): string {
    switch (estado?.toUpperCase()) {
      case 'PRESENTE':  return 'badge-presente';
      case 'AUSENTE':   return 'badge-ausente';
      case 'TARDANZA':  return 'badge-tardanza';
      case 'PERMISO':   return 'badge-permiso';
      case 'FERIADO':   return 'badge-feriado';
      default:          return 'badge-secondary';
    }
  }

  getEstadoIcon(estado: string): string {
    switch (estado?.toUpperCase()) {
      case 'PRESENTE':  return 'bi-check-circle-fill';
      case 'AUSENTE':   return 'bi-x-circle-fill';
      case 'TARDANZA':  return 'bi-clock-fill';
      case 'PERMISO':   return 'bi-file-earmark-text-fill';
      case 'FERIADO':   return 'bi-calendar-x-fill';
      default:          return 'bi-circle';
    }
  }

  getEstadoLabel(estado: string): string {
    return this.estadosAsistencia.find(e => e.value === estado?.toUpperCase())?.label || estado;
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });
  }
}