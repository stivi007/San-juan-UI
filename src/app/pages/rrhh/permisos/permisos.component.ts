import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { PermisosService, Permiso, CreatePermisoDto, UpdatePermisoDto } from '../../../services/permisos.service';
import { EmpleadosService, Empleado } from '../../../services/empleados.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-permisos',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule, FormsModule],
  templateUrl: './permisos.component.html',
  styleUrl: './permisos.component.scss'
})
export class PermisosComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  permisos: Permiso[] = [];
  isLoading = false;
  
  // Paginación
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;
  Math = Math;

  // NUEVAS PROPIEDADES PARA FILTRADO
  searchEmpleado: string = '';
  fechaInicioFilter: string = '';
  fechaFinFilter: string = '';
  isFiltering: boolean = false;

  // Modal crear/editar permiso
  showModal = false;
  permisoForm: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editingPermisoId: number | null = null;

  // Empleados para autocomplete
  empleados: Empleado[] = [];
  filteredEmpleados: Empleado[] = [];
  showEmpleadosDropdown = false;
  selectedEmpleado: Empleado | null = null;

  // Tipos de permiso
  tiposPermiso = [
    'Permiso vacaciones',
    'Permiso médico',
    'Permiso personal',
    'Permiso de maternidad',
    'Permiso de paternidad',
    'Permiso por estudio',
    'Otro'
  ];

  // Estados de permiso
  estadosPermiso = [
    { value: 'PENDIENTE', label: 'Pendiente' },
    { value: 'CURSANDO', label: 'Cursando' },
    { value: 'FINALIZADO', label: 'Finalizado' },
    { value: 'CANCELADO', label: 'Cancelado' }
  ];

  // Modal detalle permiso
  showDetailModal = false;
  selectedPermiso: Permiso | null = null;
  isLoadingDetail = false;

  // Modal cambiar estado
  showEstadoModal = false;
  estadoForm: FormGroup;
  permisoEstado: Permiso | null = null;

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
        //{ label: 'Empleados', icon: 'bi-person-badge', route: '/rrhh/empleados', roles: ['RRHH', 'ADMIN'] },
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
    private permisosService: PermisosService,
    private empleadosService: EmpleadosService,
    private fb: FormBuilder
  ) {
    this.permisoForm = this.fb.group({
      empleadoSearch: ['', Validators.required],
      idEmpleado: ['', Validators.required],
      titulo: ['', [Validators.required, Validators.minLength(3)]],
      tipo: ['', Validators.required],
      descripcion: ['', [Validators.required, Validators.minLength(10)]],
      fechaInicio: ['', Validators.required],
      fechaFin: ['', Validators.required]
    });

    this.estadoForm = this.fb.group({
      estadoPermiso: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadPermisos();
    this.loadEmpleados();
  }

  loadEmpleados() {
    this.empleadosService.getAll(1, 1000).subscribe({
      next: (response) => {
        this.empleados = response.data.filter(e => e.isActive);
        this.filteredEmpleados = this.empleados;
      },
      error: (error) => {
        console.error('Error al cargar empleados:', error);
      }
    });
  }

  loadPermisos() {
    this.isLoading = true;
    
    // Llamar al servicio con los filtros
    this.permisosService.getAll(
      this.currentPage, 
      this.itemsPerPage,
      this.searchEmpleado,
      this.fechaInicioFilter,
      this.fechaFinFilter
    ).subscribe({
      next: (response) => {
        console.log('Respuesta del backend:', response);
        this.permisos = response.data || [];
        this.totalItems = response.meta?.total || 0;
        this.totalPages = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina || 1;
        this.isLoading = false;
        
        // Mostrar mensaje si hay filtros activos y no hay resultados
        if ((this.searchEmpleado || this.fechaInicioFilter || this.fechaFinFilter) && this.permisos.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron permisos con los filtros aplicados',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar permisos:', error);
        this.isLoading = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar permisos',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los permisos',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.loadPermisos();
          }
        });
      }
    });
  }

  // Autocomplete de empleados
  onEmpleadoSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    const searchTerm = input.value.toLowerCase();
    
    if (searchTerm === '') {
      this.filteredEmpleados = this.empleados;
    } else {
      this.filteredEmpleados = this.empleados.filter(empleado =>
        empleado.nombre.toLowerCase().includes(searchTerm) ||
        empleado.apellido.toLowerCase().includes(searchTerm) ||
        empleado.ci.toLowerCase().includes(searchTerm)
      );
    }
    
    this.showEmpleadosDropdown = true;
  }

  selectEmpleado(empleado: Empleado) {
    this.selectedEmpleado = empleado;
    this.permisoForm.patchValue({
      empleadoSearch: `${empleado.nombre} ${empleado.apellido}`,
      idEmpleado: empleado.id
    });
    this.showEmpleadosDropdown = false;
  }

  onEmpleadoFocus() {
    this.showEmpleadosDropdown = true;
  }

  // Métodos de paginación
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadPermisos();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.changePage(this.currentPage + 1);
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.changePage(this.currentPage - 1);
    }
  }

  changeItemsPerPage(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.itemsPerPage = parseInt(select.value);
    this.currentPage = 1;
    this.loadPermisos();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    
    if (this.totalPages <= maxPagesToShow) {
      for (let i = 1; i <= this.totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (this.currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push(-1);
        pages.push(this.totalPages);
      } else if (this.currentPage >= this.totalPages - 2) {
        pages.push(1);
        pages.push(-1);
        for (let i = this.totalPages - 3; i <= this.totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push(-1);
        pages.push(this.currentPage - 1);
        pages.push(this.currentPage);
        pages.push(this.currentPage + 1);
        pages.push(-1);
        pages.push(this.totalPages);
      }
    }
    
    return pages;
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

  viewPermiso(permiso: Permiso) {
    if (!permiso.id) return;
    
    this.isLoadingDetail = true;
    this.showDetailModal = true;
    
    this.permisosService.getById(permiso.id).subscribe({
      next: (data) => {
        this.selectedPermiso = data;
        this.isLoadingDetail = false;
      },
      error: (error) => {
        console.error('Error al cargar detalles del permiso:', error);
        this.isLoadingDetail = false;
        this.showDetailModal = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar detalles',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los detalles del permiso',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  // editPermiso(permiso: Permiso) {
  //   this.isEditMode = true;
  //   this.editingPermisoId = permiso.id || null;
  //   this.showModal = true;

  //   // Formatear fechas para input type="date"
  //   const fechaInicio = permiso.fechaInicio ? 
  //     new Date(permiso.fechaInicio).toISOString().split('T')[0] : '';
  //   const fechaFin = permiso.fechaFin ? 
  //     new Date(permiso.fechaFin).toISOString().split('T')[0] : '';

  //   this.selectedEmpleado = permiso.empleado || null;

  //   this.permisoForm.patchValue({
  //     empleadoSearch: permiso.empleado ? `${permiso.empleado.nombre} ${permiso.empleado.apellido}` : '',
  //     idEmpleado: permiso.idEmpleado,
  //     titulo: permiso.titulo,
  //     tipo: permiso.tipo,
  //     descripcion: permiso.descripcion,
  //     fechaInicio: fechaInicio,
  //     fechaFin: fechaFin
  //   });
  // }

  deletePermiso(permiso: Permiso) {
    Swal.fire({
      icon: 'warning',
      title: '¿Eliminar permiso?',
      text: `¿Estás seguro de eliminar el permiso "${permiso.titulo}"? Esta acción no se puede deshacer.`,
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed && permiso.id) {
        this.permisosService.delete(permiso.id).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'El permiso ha sido eliminado exitosamente',
              timer: 2000,
              showConfirmButton: false
            });
            this.loadPermisos();
          },
          error: (error) => {
            console.error('Error al eliminar permiso:', error);
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: error.error?.message || 'Ocurrió un error al intentar eliminar el permiso',
              confirmButtonColor: '#3b82f6'
            });
          }
        });
      }
    });
  }

  changeEstado(permiso: Permiso) {
    this.permisoEstado = permiso;
    this.estadoForm.patchValue({
      estadoPermiso: permiso.estadoPermiso || 'PENDIENTE'
    });
    this.showEstadoModal = true;
  }

  addPermiso() {
    this.isEditMode = false;
    this.editingPermisoId = null;
    this.showModal = true;
    this.permisoForm.reset();
    this.selectedEmpleado = null;
  }

  closeModal() {
    this.showModal = false;
    this.permisoForm.reset();
    this.isEditMode = false;
    this.editingPermisoId = null;
    this.selectedEmpleado = null;
    this.showEmpleadosDropdown = false;
  }

  closeDetailModal() {
    this.showDetailModal = false;
    this.selectedPermiso = null;
  }

  closeEstadoModal() {
    this.showEstadoModal = false;
    this.estadoForm.reset();
    this.permisoEstado = null;
  }

  onSubmit() {
    if (this.permisoForm.invalid) {
      Object.keys(this.permisoForm.controls).forEach(key => {
        this.permisoForm.get(key)?.markAsTouched();
      });
      
      Swal.fire({
        icon: 'warning',
        title: 'Formulario incompleto',
        text: 'Por favor completa todos los campos requeridos',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    // Validar fechas
    const fechaInicio = new Date(this.permisoForm.value.fechaInicio);
    const fechaFin = new Date(this.permisoForm.value.fechaFin);

    if (fechaFin < fechaInicio) {
      Swal.fire({
        icon: 'warning',
        title: 'Fechas inválidas',
        text: 'La fecha de fin debe ser posterior a la fecha de inicio',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    this.isSubmitting = true;
    const formValue = this.permisoForm.value;

    if (this.isEditMode && this.editingPermisoId) {
      // Actualizar permiso
      const updateData: UpdatePermisoDto = {
        titulo: formValue.titulo,
        tipo: formValue.tipo,
        descripcion: formValue.descripcion,
        fechaInicio: formValue.fechaInicio,
        fechaFin: formValue.fechaFin
      };

      this.permisosService.update(this.editingPermisoId, updateData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Permiso actualizado!',
            text: 'El permiso ha sido actualizado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadPermisos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al actualizar permiso:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al actualizar permiso',
            text: error.error?.message || 'Ocurrió un error al intentar actualizar el permiso',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    } else {
      // Crear nuevo permiso
      const newPermiso: CreatePermisoDto = {
        idEmpleado: parseInt(formValue.idEmpleado),
        titulo: formValue.titulo,
        tipo: formValue.tipo,
        descripcion: formValue.descripcion,
        fechaInicio: formValue.fechaInicio,
        fechaFin: formValue.fechaFin
      };

      this.permisosService.create(newPermiso).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Permiso creado!',
            text: 'El permiso ha sido registrado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadPermisos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al crear permiso:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al crear permiso',
            text: error.error?.message || 'Ocurrió un error al intentar crear el permiso',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    }
  }

  onSubmitEstado() {
    if (this.estadoForm.invalid || !this.permisoEstado?.id) {
      return;
    }

    const newEstado = this.estadoForm.value.estadoPermiso;

    this.permisosService.update(this.permisoEstado.id, { estadoPermiso: newEstado }).subscribe({
      next: () => {
        this.closeEstadoModal();
        
        Swal.fire({
          icon: 'success',
          title: '¡Estado actualizado!',
          text: 'El estado del permiso ha sido actualizado exitosamente',
          timer: 2000,
          showConfirmButton: false
        });
        
        this.loadPermisos();
      },
      error: (error) => {
        console.error('Error al actualizar estado:', error);
        
        Swal.fire({
          icon: 'error',
          title: 'Error al actualizar estado',
          text: error.error?.message || 'Ocurrió un error al intentar actualizar el estado',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }


  // Método para aplicar filtros
applyFilters() {
  // Validar que si hay fechaFin, también haya fechaInicio
  if (this.fechaFinFilter && !this.fechaInicioFilter) {
    Swal.fire({
      icon: 'warning',
      title: 'Filtro incompleto',
      text: 'Debe especificar una fecha de inicio para filtrar por fecha de fin',
      confirmButtonColor: '#3b82f6'
    });
    return;
  }

  // Validar que fechaFin sea posterior a fechaInicio
  if (this.fechaInicioFilter && this.fechaFinFilter) {
    const inicio = new Date(this.fechaInicioFilter);
    const fin = new Date(this.fechaFinFilter);
    
    if (fin < inicio) {
      Swal.fire({
        icon: 'warning',
        title: 'Fechas inválidas',
        text: 'La fecha de fin debe ser posterior a la fecha de inicio',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }
  }

  this.currentPage = 1; // Reiniciar a la primera página
  this.isFiltering = true;
  this.loadPermisos();
}

// Método para limpiar filtros
clearFilters() {
  this.searchEmpleado = '';
  this.fechaInicioFilter = '';
  this.fechaFinFilter = '';
  this.isFiltering = false;
  this.currentPage = 1;
  this.loadPermisos();
}

// Método para detectar Enter en el input de búsqueda
onSearchKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    this.applyFilters();
  }
}

// Método para formatear fecha para mostrar
formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}


  getEstadoBadgeClass(estado: string): string {
    const estadoUpper = estado?.toUpperCase();
    switch (estadoUpper) {
      case 'PENDIENTE':
        return 'badge-warning';
      case 'CURSANDO':
        return 'badge-info';
      case 'FINALIZADO':
        return 'badge-success';
      case 'CANCELADO':
        return 'badge-danger';
      default:
        return 'badge-secondary';
    }
  }

  getEstadoLabel(estado: string): string {
    const estadoObj = this.estadosPermiso.find(e => e.value === estado?.toUpperCase());
    return estadoObj ? estadoObj.label : estado;
  }

  getRolBadgeClass(rol: string): string {
    switch (rol) {
      case 'ADMIN':
        return 'badge-danger';
      case 'ALMACENISTA':
        return 'badge-info';
      case 'RRHH':
        return 'badge-warning';
      case 'VENTAS':
        return 'badge-success';
      default:
        return 'badge-secondary';
    }
  }
}