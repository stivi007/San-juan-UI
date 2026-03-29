import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { EmpleadosService, Empleado, CreateEmpleadoDto, UpdateEmpleadoDto, TipoEmpleado } from '../../../services/empleados.service';
import { TiposEmpleadoService } from '../../../services/tipos-empleado.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule, FormsModule],
  templateUrl: './empleados.component.html',
  styleUrl: './empleados.component.scss'
})
export class EmpleadosComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  empleados: Empleado[] = [];
  isLoading = false;
  
  // Paginación
  currentPage: number = 1;
  itemsPerPage: number = 5;
  totalItems: number = 0;
  totalPages: number = 0;
  Math = Math;

    // NUEVAS PROPIEDADES PARA FILTRADO
  searchTerm: string = '';
  selectedRol: string = '';
  isFiltering: boolean = false;
  
  // Opciones de roles
  rolesEmpleado = [
    { value: '', label: 'Todos los roles' },
    { value: 'ADMIN', label: 'Administrador' },
    { value: 'ALMACENISTA', label: 'Almacenista' },
    { value: 'VENTAS', label: 'Ventas' },
    { value: 'RRHH', label: 'Recursos Humanos' }
  ];

  // Modal crear/editar empleado
  showModal = false;
  empleadoForm: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editingEmpleadoId: number | null = null;

  // Tipos de empleado
  tiposEmpleado: TipoEmpleado[] = [];

  // Roles disponibles
  roles = [
    { value: 'ADMIN', label: 'Administrador' },
    { value: 'ALMACENISTA', label: 'Almacenista' },
    { value: 'RRHH', label: 'Recursos Humanos' },
    { value: 'VENTAS', label: 'Ventas' }
  ];

  // Modal detalle empleado
  showDetailModal = false;
  selectedEmpleado: Empleado | null = null;
  isLoadingDetail = false;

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
    private empleadosService: EmpleadosService,
    private tiposEmpleadoService: TiposEmpleadoService,
    private fb: FormBuilder
  ) {
    this.empleadoForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      apellido: ['', [Validators.required, Validators.minLength(2)]],
      ci: ['', [Validators.required, Validators.minLength(5)]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      rol: ['', Validators.required],
      sueldo: ['', [Validators.required, Validators.min(0)]],
      tipoId: ['', Validators.required],
      fechaIngreso: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadEmpleados();
    this.loadTiposEmpleado();
  }

  loadTiposEmpleado() {
    this.tiposEmpleadoService.getAllSimple().subscribe({
      next: (data) => {
        this.tiposEmpleado = data;
      },
      error: (error) => {
        console.error('Error al cargar tipos de empleado:', error);
      }
    });
  }

  loadEmpleados() {
    this.isLoading = true;
    
    // Llamar al servicio con los filtros
    this.empleadosService.getAll(
      this.currentPage, 
      this.itemsPerPage,
      this.searchTerm,
      this.selectedRol
    ).subscribe({
      next: (response) => {
        console.log('Respuesta del backend:', response);
        this.empleados = response.data || [];
        this.totalItems = response.meta?.total || 0;
        this.totalPages = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina || 1;
        this.isLoading = false;
        
        // Mostrar mensaje si hay filtros activos y no hay resultados
        if ((this.searchTerm || this.selectedRol) && this.empleados.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron empleados con los filtros aplicados',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar empleados:', error);
        this.isLoading = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar empleados',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los empleados',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.loadEmpleados();
          }
        });
      }
    });
  }

  // Métodos de paginación
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadEmpleados();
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
    this.loadEmpleados();
  }


  // Método para aplicar filtros
applyFilters() {
  this.currentPage = 1; // Reiniciar a la primera página
  this.isFiltering = true;
  this.loadEmpleados();
}

// Método para limpiar filtros
clearFilters() {
  this.searchTerm = '';
  this.selectedRol = '';
  this.isFiltering = false;
  this.currentPage = 1;
  this.loadEmpleados();
}

// Método para detectar Enter en el input de búsqueda
onSearchKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    this.applyFilters();
  }
}

// Método para obtener el label del rol
getRolLabel(value: string): string {
  const rol = this.rolesEmpleado.find(r => r.value === value);
  return rol ? rol.label : value;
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

  viewEmpleado(empleado: Empleado) {
    if (!empleado.id) return;
    
    this.isLoadingDetail = true;
    this.showDetailModal = true;
    
    this.empleadosService.getById(empleado.id).subscribe({
      next: (data) => {
        this.selectedEmpleado = data;
        this.isLoadingDetail = false;
      },
      error: (error) => {
        console.error('Error al cargar detalles del empleado:', error);
        this.isLoadingDetail = false;
        this.showDetailModal = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar detalles',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los detalles del empleado',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  editEmpleado(empleado: Empleado) {
    this.isEditMode = true;
    this.editingEmpleadoId = empleado.id || null;
    this.showModal = true;

    // Formatear fecha para input type="date"
    const fechaFormateada = empleado.fechaIngreso ? 
      new Date(empleado.fechaIngreso).toISOString().split('T')[0] : '';

    this.empleadoForm.patchValue({
      nombre: empleado.nombre,
      apellido: empleado.apellido,
      ci: empleado.ci,
      password: '', // No mostrar password por seguridad
      rol: empleado.rol,
      sueldo: empleado.sueldo,
      tipoId: empleado.idTipo || empleado.tipoId,
      fechaIngreso: fechaFormateada
    });

    // En modo edición, password no es requerido
    this.empleadoForm.get('password')?.clearValidators();
    this.empleadoForm.get('password')?.updateValueAndValidity();
  }

  deleteEmpleado(empleado: Empleado) {
    Swal.fire({
      icon: 'warning',
      title: '¿Eliminar empleado?',
      text: `¿Estás seguro de eliminar a "${empleado.nombre} ${empleado.apellido}"? Esta acción no se puede deshacer.`,
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed && empleado.id) {
        this.empleadosService.delete(empleado.id).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'El empleado ha sido eliminado exitosamente',
              timer: 2000,
              showConfirmButton: false
            });
            this.loadEmpleados();
          },
          error: (error) => {
            console.error('Error al eliminar empleado:', error);
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: error.error?.message || 'Ocurrió un error al intentar eliminar el empleado',
              confirmButtonColor: '#3b82f6'
            });
          }
        });
      }
    });
  }

  addEmpleado() {
    this.isEditMode = false;
    this.editingEmpleadoId = null;
    this.showModal = true;
    this.empleadoForm.reset();

    // En modo creación, password es requerido
    this.empleadoForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.empleadoForm.get('password')?.updateValueAndValidity();
  }

  closeModal() {
    this.showModal = false;
    this.empleadoForm.reset();
    this.isEditMode = false;
    this.editingEmpleadoId = null;
  }

  closeDetailModal() {
    this.showDetailModal = false;
    this.selectedEmpleado = null;
  }

  onSubmit() {
    if (this.empleadoForm.invalid) {
      Object.keys(this.empleadoForm.controls).forEach(key => {
        this.empleadoForm.get(key)?.markAsTouched();
      });
      
      Swal.fire({
        icon: 'warning',
        title: 'Formulario incompleto',
        text: 'Por favor completa todos los campos requeridos',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    this.isSubmitting = true;
    const formValue = this.empleadoForm.value;

    if (this.isEditMode && this.editingEmpleadoId) {
      // Actualizar empleado
      const updateData: UpdateEmpleadoDto = {
        nombre: formValue.nombre,
        apellido: formValue.apellido,
        ci: formValue.ci,
        rol: formValue.rol,
        sueldo: parseFloat(formValue.sueldo),
        tipoId: parseInt(formValue.tipoId),
        fechaIngreso: formValue.fechaIngreso
      };

      // Solo incluir password si se ingresó uno nuevo
      if (formValue.password) {
        updateData.password = formValue.password;
      }

      this.empleadosService.update(this.editingEmpleadoId, updateData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Empleado actualizado!',
            text: 'El empleado ha sido actualizado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadEmpleados();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al actualizar empleado:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al actualizar empleado',
            text: error.error?.message || 'Ocurrió un error al intentar actualizar el empleado',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    } else {
      // Crear nuevo empleado
      const newEmpleado: CreateEmpleadoDto = {
        nombre: formValue.nombre,
        apellido: formValue.apellido,
        ci: formValue.ci,
        password: formValue.password,
        rol: formValue.rol,
        sueldo: parseFloat(formValue.sueldo),
        tipoId: parseInt(formValue.tipoId),
        fechaIngreso: formValue.fechaIngreso
      };

      this.empleadosService.create(newEmpleado).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Empleado creado!',
            text: 'El empleado ha sido registrado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadEmpleados();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al crear empleado:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al crear empleado',
            text: error.error?.message || 'Ocurrió un error al intentar crear el empleado',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    }
  }

  // getRolLabel(rol: string): string {
  //   const rolObj = this.roles.find(r => r.value === rol);
  //   return rolObj ? rolObj.label : rol;
  // }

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