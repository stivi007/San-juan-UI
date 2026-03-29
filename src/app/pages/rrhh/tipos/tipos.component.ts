import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { TiposEmpleadoService, TipoEmpleado, CreateTipoEmpleadoDto, UpdateTipoEmpleadoDto } from '../../../services/tipos-empleado.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-tipos',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule],
  templateUrl: './tipos.component.html',
  styleUrl: './tipos.component.scss'
})
export class TiposComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  tipos: TipoEmpleado[] = [];
  isLoading = false;
  
  // Paginación
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalItems: number = 0;
  totalPages: number = 0;
  Math = Math;

  // Modal crear/editar tipo
  showModal = false;
  tipoForm: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editingTipoId: number | null = null;

  // Modal detalle tipo
  showDetailModal = false;
  selectedTipo: TipoEmpleado | null = null;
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
    private tiposService: TiposEmpleadoService,
    private fb: FormBuilder
  ) {
    this.tipoForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadTipos();
  }

  loadTipos() {
    this.isLoading = true;
    
    this.tiposService.getAll(this.currentPage, this.itemsPerPage).subscribe({
      next: (response) => {
        console.log('Respuesta del backend:', response);
        this.tipos = response.data || [];
        this.totalItems = response.meta?.total || 0;
        this.totalPages = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina || 1;
        this.isLoading = false;
        
        if (this.tipos.length === 0 && this.currentPage === 1) {
          Swal.fire({
            icon: 'info',
            title: 'Sin tipos de empleados',
            text: 'No hay tipos de empleados registrados en el sistema',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar tipos:', error);
        this.isLoading = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar tipos',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los tipos de empleados',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.loadTipos();
          }
        });
      }
    });
  }

  // Métodos de paginación
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadTipos();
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
    this.loadTipos();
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

  viewTipo(tipo: TipoEmpleado) {
    if (!tipo.id) return;
    
    this.isLoadingDetail = true;
    this.showDetailModal = true;
    
    this.tiposService.getById(tipo.id).subscribe({
      next: (data) => {
        this.selectedTipo = data;
        this.isLoadingDetail = false;
      },
      error: (error) => {
        console.error('Error al cargar detalles del tipo:', error);
        this.isLoadingDetail = false;
        this.showDetailModal = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar detalles',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los detalles del tipo',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  editTipo(tipo: TipoEmpleado) {
    this.isEditMode = true;
    this.editingTipoId = tipo.id || null;
    this.showModal = true;

    this.tipoForm.patchValue({
      nombre: tipo.nombre,
      descripcion: tipo.descripcion
    });
  }

  deleteTipo(tipo: TipoEmpleado) {
    Swal.fire({
      icon: 'warning',
      title: '¿Eliminar tipo de empleado?',
      text: `¿Estás seguro de eliminar "${tipo.nombre}"? Esta acción no se puede deshacer.`,
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed && tipo.id) {
        this.tiposService.delete(tipo.id).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'El tipo de empleado ha sido eliminado exitosamente',
              timer: 2000,
              showConfirmButton: false
            });
            this.loadTipos();
          },
          error: (error) => {
            console.error('Error al eliminar tipo:', error);
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: error.error?.message || 'Ocurrió un error al intentar eliminar el tipo de empleado',
              confirmButtonColor: '#3b82f6'
            });
          }
        });
      }
    });
  }

  addTipo() {
    this.isEditMode = false;
    this.editingTipoId = null;
    this.showModal = true;
    this.tipoForm.reset();
  }

  closeModal() {
    this.showModal = false;
    this.tipoForm.reset();
    this.isEditMode = false;
    this.editingTipoId = null;
  }

  closeDetailModal() {
    this.showDetailModal = false;
    this.selectedTipo = null;
  }

  onSubmit() {
    if (this.tipoForm.invalid) {
      Object.keys(this.tipoForm.controls).forEach(key => {
        this.tipoForm.get(key)?.markAsTouched();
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
    const formValue = this.tipoForm.value;

    if (this.isEditMode && this.editingTipoId) {
      // Actualizar tipo
      const updateData: UpdateTipoEmpleadoDto = {
        nombre: formValue.nombre,
        descripcion: formValue.descripcion
      };

      this.tiposService.update(this.editingTipoId, updateData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Tipo actualizado!',
            text: 'El tipo de empleado ha sido actualizado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadTipos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al actualizar tipo:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al actualizar tipo',
            text: error.error?.message || 'Ocurrió un error al intentar actualizar el tipo de empleado',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    } else {
      // Crear nuevo tipo
      const newTipo: CreateTipoEmpleadoDto = {
        nombre: formValue.nombre,
        descripcion: formValue.descripcion
      };

      this.tiposService.create(newTipo).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Tipo creado!',
            text: 'El tipo de empleado ha sido registrado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadTipos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al crear tipo:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al crear tipo',
            text: error.error?.message || 'Ocurrió un error al intentar crear el tipo de empleado',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    }
  }
}