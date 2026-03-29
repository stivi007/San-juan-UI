import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { ClientesService, Cliente, CreateClienteDto, UpdateClienteDto } from '../../../services/clientes.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule,FormsModule],
  templateUrl: './clientes.component.html',
  styleUrl: './clientes.component.scss'
})
export class ClientesComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  clientes: Cliente[] = [];
  isLoading = false;
  
  // Paginación
  currentPage: number = 1;
  itemsPerPage: number = 5;
  totalItems: number = 0;
  totalPages: number = 0;
  Math = Math;

    // NUEVAS PROPIEDADES PARA FILTRADO
  searchTerm: string = '';
  isFiltering: boolean = false;

  // Modal y formulario
  showModal = false;
  clienteForm: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editingClienteId: number | null = null;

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
    private clientesService: ClientesService,
    private fb: FormBuilder
  ) {
    this.clienteForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      telefono: ['', [
        Validators.required, 
        Validators.pattern(/^[0-9]{8}$/),
        Validators.minLength(8),
        Validators.maxLength(8)
      ]],
      direccion: ['', [Validators.required, Validators.minLength(5)]]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadClientes();
  }

  loadClientes() {
    this.isLoading = true;
    
    // Llamar al servicio con el filtro
    this.clientesService.getAll(
      this.currentPage, 
      this.itemsPerPage,
      this.searchTerm
    ).subscribe({
      next: (response) => {
        console.log('Respuesta del backend:', response);
        this.clientes = response.data || [];
        this.totalItems = response.meta?.total || 0;
        this.totalPages = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina || 1;
        this.isLoading = false;
        
        // Mostrar mensaje si hay filtro activo y no hay resultados
        if (this.searchTerm && this.clientes.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron clientes con el filtro aplicado',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar clientes:', error);
        this.isLoading = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar clientes',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los clientes',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.loadClientes();
          }
        });
      }
    });
  }

  // Métodos de paginación
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadClientes();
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
    this.loadClientes();
  }



  // Método para aplicar filtro
applyFilter() {
  this.currentPage = 1; // Reiniciar a la primera página
  this.isFiltering = true;
  this.loadClientes();
}

// Método para limpiar filtro
clearFilter() {
  this.searchTerm = '';
  this.isFiltering = false;
  this.currentPage = 1;
  this.loadClientes();
}

// Método para detectar Enter en el input de búsqueda
onSearchKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    this.applyFilter();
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

  editCliente(cliente: Cliente) {
    this.isEditMode = true;
    this.editingClienteId = cliente.idCliente || null;
    this.showModal = true;

    this.clienteForm.patchValue({
      nombre: cliente.nombre,
      telefono: cliente.telefono,
      direccion: cliente.direccion
    });
  }

  deleteCliente(cliente: Cliente) {
    Swal.fire({
      icon: 'warning',
      title: '¿Eliminar cliente?',
      text: `¿Estás seguro de eliminar a "${cliente.nombre}"? Esta acción no se puede deshacer.`,
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed && cliente.idCliente) {
        this.clientesService.delete(cliente.idCliente).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'El cliente ha sido eliminado exitosamente',
              timer: 2000,
              showConfirmButton: false
            });
            this.loadClientes();
          },
          error: (error) => {
            console.error('Error al eliminar cliente:', error);
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: error.error?.message || 'Ocurrió un error al intentar eliminar el cliente',
              confirmButtonColor: '#3b82f6'
            });
          }
        });
      }
    });
  }

  addCliente() {
    this.isEditMode = false;
    this.editingClienteId = null;
    this.showModal = true;
    this.clienteForm.reset();
  }

  closeModal() {
    this.showModal = false;
    this.clienteForm.reset();
    this.isEditMode = false;
    this.editingClienteId = null;
  }

  onSubmit() {
    if (this.clienteForm.invalid) {
      Object.keys(this.clienteForm.controls).forEach(key => {
        this.clienteForm.get(key)?.markAsTouched();
      });
      
      Swal.fire({
        icon: 'warning',
        title: 'Formulario incompleto',
        text: 'Por favor completa todos los campos requeridos correctamente',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    this.isSubmitting = true;
    const formValue = this.clienteForm.value;

    if (this.isEditMode && this.editingClienteId) {
      // Actualizar cliente
      const updateData: UpdateClienteDto = {
        nombre: formValue.nombre,
        telefono: parseInt(formValue.telefono),
        direccion: formValue.direccion
      };

      this.clientesService.update(this.editingClienteId, updateData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Cliente actualizado!',
            text: 'El cliente ha sido actualizado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadClientes();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al actualizar cliente:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al actualizar cliente',
            text: error.error?.message || 'Ocurrió un error al intentar actualizar el cliente',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    } else {
      // Crear nuevo cliente
      const newCliente: CreateClienteDto = {
        nombre: formValue.nombre,
        telefono: parseInt(formValue.telefono),
        direccion: formValue.direccion
      };

      this.clientesService.create(newCliente).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Cliente creado!',
            text: 'El cliente ha sido registrado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadClientes();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al crear cliente:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al crear cliente',
            text: error.error?.message || 'Ocurrió un error al intentar crear el cliente',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    }
  }

  // Método auxiliar para obtener el mensaje de error del teléfono
  getTelefonoErrorMessage(): string {
    const telefonoControl = this.clienteForm.get('telefono');
    if (telefonoControl?.hasError('required')) {
      return 'El teléfono es requerido';
    }
    if (telefonoControl?.hasError('pattern') || telefonoControl?.hasError('minlength') || telefonoControl?.hasError('maxlength')) {
      return 'El teléfono debe tener exactamente 8 dígitos';
    }
    return '';
  }
}
