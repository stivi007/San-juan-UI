import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // ← AGREGAR
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { ProveedoresService, Proveedor, CreateProveedorDto, UpdateProveedorDto } from '../../../services/proveedores.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule,FormsModule],
  templateUrl: './proveedores.component.html',
  styleUrl: './proveedores.component.scss'
})
export class ProveedoresComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  proveedores: Proveedor[] = [];
  isLoading = false;
  
  // Paginación
  currentPage: number = 1;
  itemsPerPage: number = 5;
  totalItems: number = 0;
  totalPages: number = 0;
  Math = Math;

    // NUEVAS PROPIEDADES PARA FILTRADO
  searchTerm: string = '';
  searchDireccion: string = '';
  isFiltering: boolean = false;

  // Modal y formulario
  showModal = false;
  proveedorForm: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editingProveedorId: number | null = null;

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
    private proveedoresService: ProveedoresService,
    private fb: FormBuilder
  ) {
    this.proveedorForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      telefono: ['', [Validators.required, Validators.pattern(/^[0-9]{8,}$/)]],
      direccion: ['', [Validators.required, Validators.minLength(5)]],
      email: ['', [Validators.email]]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadProveedores();
  }

  loadProveedores() {
    this.isLoading = true;
    
    // Llamar al servicio con los filtros
    this.proveedoresService.getAll(
      this.currentPage, 
      this.itemsPerPage,
      this.searchTerm,
      this.searchDireccion
    ).subscribe({
      next: (response) => {
        console.log('Respuesta del backend:', response);
        this.proveedores = response.data || [];
        this.totalItems = response.meta?.total || 0;
        this.totalPages = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina || 1;
        this.isLoading = false;
        
        // Mostrar mensaje si hay filtros activos y no hay resultados
        if ((this.searchTerm || this.searchDireccion) && this.proveedores.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron proveedores con los filtros aplicados',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar proveedores:', error);
        this.isLoading = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar proveedores',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los proveedores',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.loadProveedores();
          }
        });
      }
    });
  }

  // Métodos de paginación
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadProveedores();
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
    this.loadProveedores();
  }

  // Método para aplicar filtros
applyFilters() {
  this.currentPage = 1; // Reiniciar a la primera página
  this.isFiltering = true;
  this.loadProveedores();
}

// Método para limpiar filtros
clearFilters() {
  this.searchTerm = '';
  this.searchDireccion = '';
  this.isFiltering = false;
  this.currentPage = 1;
  this.loadProveedores();
}

// Método para detectar Enter en el input de búsqueda
onSearchKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    this.applyFilters();
  }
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

  viewProveedor(proveedor: Proveedor) {
    Swal.fire({
      icon: 'info',
      title: 'Detalles del Proveedor',
      html: `
        <div style="text-align: left; padding: 1rem;">
          <p><strong>Nombre:</strong> ${proveedor.nombre}</p>
          <p><strong>Teléfono:</strong> ${proveedor.telefono}</p>
          <p><strong>Dirección:</strong> ${proveedor.direccion}</p>
          ${proveedor.email ? `<p><strong>Email:</strong> ${proveedor.email}</p>` : ''}
          <p><strong>Estado:</strong> ${proveedor.disponible ? 
            '<span style="color: #16a34a;">Disponible</span>' : 
            '<span style="color: #dc2626;">No disponible</span>'}</p>
        </div>
      `,
      confirmButtonColor: '#dc2626',
      confirmButtonText: 'Cerrar'
    });
  }

  editProveedor(proveedor: Proveedor) {
    this.isEditMode = true;
    this.editingProveedorId = proveedor.idProveedor || null;
    this.showModal = true;

    this.proveedorForm.patchValue({
      nombre: proveedor.nombre,
      telefono: proveedor.telefono,
      direccion: proveedor.direccion,
      email: proveedor.email || ''
    });
  }

  deleteProveedor(proveedor: Proveedor) {
    Swal.fire({
      icon: 'warning',
      title: '¿Eliminar proveedor?',
      text: `¿Estás seguro de eliminar "${proveedor.nombre}"? Esta acción no se puede deshacer.`,
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed && proveedor.idProveedor) {
        this.proveedoresService.delete(proveedor.idProveedor).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'El proveedor ha sido eliminado exitosamente',
              timer: 2000,
              showConfirmButton: false
            });
            this.loadProveedores();
          },
          error: (error) => {
            console.error('Error al eliminar proveedor:', error);
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: error.error?.message || 'Ocurrió un error al intentar eliminar el proveedor',
              confirmButtonColor: '#3b82f6'
            });
          }
        });
      }
    });
  }

  addProveedor() {
    this.isEditMode = false;
    this.editingProveedorId = null;
    this.showModal = true;
    this.proveedorForm.reset();
  }

  closeModal() {
    this.showModal = false;
    this.proveedorForm.reset();
    this.isEditMode = false;
    this.editingProveedorId = null;
  }

  onSubmit() {
    if (this.proveedorForm.invalid) {
      Object.keys(this.proveedorForm.controls).forEach(key => {
        this.proveedorForm.get(key)?.markAsTouched();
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
    const formValue = this.proveedorForm.value;

    if (this.isEditMode && this.editingProveedorId) {
      // Actualizar proveedor
      const updateData: UpdateProveedorDto = {
        nombre: formValue.nombre,
        telefono: parseInt(formValue.telefono),
        direccion: formValue.direccion,
        email: formValue.email || undefined
      };

      this.proveedoresService.update(this.editingProveedorId, updateData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Proveedor actualizado!',
            text: 'El proveedor ha sido actualizado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadProveedores();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al actualizar proveedor:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al actualizar proveedor',
            text: error.error?.message || 'Ocurrió un error al intentar actualizar el proveedor',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    } else {
      // Crear nuevo proveedor
      const newProveedor: CreateProveedorDto = {
        nombre: formValue.nombre,
        telefono: parseInt(formValue.telefono),
        direccion: formValue.direccion,
        email: formValue.email || undefined
      };

      this.proveedoresService.create(newProveedor).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Proveedor creado!',
            text: 'El proveedor ha sido registrado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadProveedores();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al crear proveedor:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al crear proveedor',
            text: error.error?.message || 'Ocurrió un error al intentar crear el proveedor',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    }
  }
}