import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { FormsModule } from '@angular/forms';
import { InsumosService, Insumo, CreateInsumoDto, UpdateInsumoDto } from '../../../services/insumos.service';
import { ProveedoresService, Proveedor } from '../../../services/proveedores.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-insumos',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule, FormsModule],
  templateUrl: './insumos.component.html',
  styleUrl: './insumos.component.scss'
})
export class InsumosComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  insumos: Insumo[] = [];
  isLoading = false;
  
  // Paginación
  currentPage: number = 1;
  itemsPerPage: number = 5;
  totalItems: number = 0;
  totalPages: number = 0;
  Math = Math;

  // NUEVAS PROPIEDADES PARA FILTRADO
  searchTerm: string = '';
  selectedNivelStock: string = '';
  isFiltering: boolean = false;
  
  // Opciones de nivel de stock (rangos diferentes a productos)
  nivelesStock = [
    { value: '', label: 'Todos los niveles' },
    { value: 'bajo', label: 'Stock Bajo (< 15)' },
    { value: 'medio', label: 'Stock Medio (15-29)' },
    { value: 'alto', label: 'Stock Alto (≥ 30)' }
  ];

  // Modal y formulario
  showModal = false;
  insumoForm: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editingInsumoId: number | null = null;
  
  // NUEVAS PROPIEDADES PARA SACAR INSUMO
  showSacarModal = false;
  sacarInsumoForm!: FormGroup;
  selectedInsumoSacar: Insumo | null = null;
  
  // Proveedores para autocomplete
  proveedores: Proveedor[] = [];
  filteredProveedores: Proveedor[] = [];
  showProveedoresDropdown = false;
  selectedProveedor: Proveedor | null = null;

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
    private insumosService: InsumosService,
    private proveedoresService: ProveedoresService,
    private fb: FormBuilder
  ) {
    this.insumoForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: ['', [Validators.required, Validators.minLength(5)]],
      precio: ['', [Validators.required, Validators.min(0)]],
      stock: ['', [Validators.required, Validators.min(0)]],
      proveedorSearch: ['', Validators.required],
      idProveedor: ['', Validators.required]
    });

    // INICIALIZAR FORMULARIO DE SACAR INSUMO
    this.sacarInsumoForm = this.fb.group({
      cantidad: ['', [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadInsumos();
    this.loadProveedores();
  }

  loadProveedores() {
    this.proveedoresService.getAllProveedores().subscribe({
      next: (data) => {
        this.proveedores = data;
        this.filteredProveedores = data;
      },
      error: (error) => {
        console.error('Error al cargar proveedores:', error);
      }
    });
  }

  loadInsumos() {
    this.isLoading = true;
    
    this.insumosService.getAll(
      this.currentPage, 
      this.itemsPerPage,
      this.searchTerm,
      this.selectedNivelStock
    ).subscribe({
      next: (response) => {
        console.log('Respuesta del backend:', response);
        this.insumos = response.data || [];
        this.totalItems = response.meta?.total || 0;
        this.totalPages = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina || 1;
        this.isLoading = false;
        
        if ((this.searchTerm || this.selectedNivelStock) && this.insumos.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron insumos con los filtros aplicados',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar insumos:', error);
        this.isLoading = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar insumos',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los insumos',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.loadInsumos();
          }
        });
      }
    });
  }

  onProveedorSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    const searchTerm = input.value.toLowerCase();
    
    if (searchTerm === '') {
      this.filteredProveedores = this.proveedores;
    } else {
      this.filteredProveedores = this.proveedores.filter(proveedor =>
        proveedor.nombre.toLowerCase().includes(searchTerm)
      );
    }
    
    this.showProveedoresDropdown = true;
  }

  selectProveedor(proveedor: Proveedor) {
    this.selectedProveedor = proveedor;
    this.insumoForm.patchValue({
      proveedorSearch: proveedor.nombre,
      idProveedor: proveedor.idProveedor
    });
    this.showProveedoresDropdown = false;
  }

  onProveedorFocus() {
    this.showProveedoresDropdown = true;
  }

  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadInsumos();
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
    this.loadInsumos();
  }

  applyFilters() {
    this.currentPage = 1;
    this.isFiltering = true;
    this.loadInsumos();
  }

  clearFilters() {
    this.searchTerm = '';
    this.selectedNivelStock = '';
    this.isFiltering = false;
    this.currentPage = 1;
    this.loadInsumos();
  }

  onSearchKeyup(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      this.applyFilters();
    }
  }

  getNivelStockLabel(value: string): string {
    const nivel = this.nivelesStock.find(n => n.value === value);
    return nivel ? nivel.label : value;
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
      }
    });
  }

  editInsumo(insumo: Insumo) {
    this.isEditMode = true;
    this.editingInsumoId = insumo.idInsumo || null;
    this.showModal = true;

    const proveedor = this.proveedores.find(p => p.nombre === insumo.proveedor.nombre);
    
    if (proveedor) {
      this.selectedProveedor = proveedor;
    }

    this.insumoForm.patchValue({
      nombre: insumo.nombre,
      descripcion: insumo.descripcion,
      precio: insumo.precio,
      stock: insumo.stock,
      proveedorSearch: insumo.proveedor.nombre,
      idProveedor: proveedor?.idProveedor || null
    });
  }

  deleteInsumo(insumo: Insumo) {
    Swal.fire({
      icon: 'warning',
      title: '¿Eliminar insumo?',
      text: `¿Estás seguro de eliminar "${insumo.nombre}"? Esta acción no se puede deshacer.`,
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed && insumo.idInsumo) {
        this.insumosService.delete(insumo.idInsumo).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'El insumo ha sido eliminado exitosamente',
              timer: 2000,
              showConfirmButton: false
            });
            this.loadInsumos();
          },
          error: (error) => {
            console.error('Error al eliminar insumo:', error);
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: error.error?.message || 'Ocurrió un error al intentar eliminar el insumo',
              confirmButtonColor: '#3b82f6'
            });
          }
        });
      }
    });
  }

  addInsumo() {
    this.isEditMode = false;
    this.editingInsumoId = null;
    this.showModal = true;
    this.insumoForm.reset();
    this.selectedProveedor = null;
    this.filteredProveedores = this.proveedores;
  }

  closeModal() {
    this.showModal = false;
    this.insumoForm.reset();
    this.selectedProveedor = null;
    this.showProveedoresDropdown = false;
    this.isEditMode = false;
    this.editingInsumoId = null;
  }

  onSubmit() {
    if (this.insumoForm.invalid) {
      Object.keys(this.insumoForm.controls).forEach(key => {
        this.insumoForm.get(key)?.markAsTouched();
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
    const formValue = this.insumoForm.value;

    if (this.isEditMode && this.editingInsumoId) {
      const updateData: UpdateInsumoDto = {
        nombre: formValue.nombre,
        descripcion: formValue.descripcion,
        precio: parseFloat(formValue.precio),
        stock: parseInt(formValue.stock),
        idProveedor: formValue.idProveedor
      };

      this.insumosService.update(this.editingInsumoId, updateData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Insumo actualizado!',
            text: 'El insumo ha sido actualizado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadInsumos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al actualizar insumo:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al actualizar insumo',
            text: error.error?.message || 'Ocurrió un error al intentar actualizar el insumo',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    } else {
      const newInsumo: CreateInsumoDto = {
        nombre: formValue.nombre,
        descripcion: formValue.descripcion,
        precio: parseFloat(formValue.precio),
        stock: parseInt(formValue.stock),
        idProveedor: formValue.idProveedor
      };

      this.insumosService.create(newInsumo).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Insumo creado!',
            text: 'El insumo ha sido registrado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadInsumos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al crear insumo:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al crear insumo',
            text: error.error?.message || 'Ocurrió un error al intentar crear el insumo',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    }
  }

  // ===== NUEVOS MÉTODOS PARA SACAR INSUMO =====

  openSacarModal(insumo: Insumo) {
    this.selectedInsumoSacar = insumo;
    this.sacarInsumoForm.reset();
    this.sacarInsumoForm.patchValue({ cantidad: '' });
    this.showSacarModal = true;
  }

  closeSacarModal() {
    this.showSacarModal = false;
    this.selectedInsumoSacar = null;
    this.sacarInsumoForm.reset();
  }

  getStockResultante(): number {
    if (!this.selectedInsumoSacar) return 0;
    const cantidad = this.sacarInsumoForm.get('cantidad')?.value || 0;
    return this.selectedInsumoSacar.stock - cantidad;
  }

  hasSufficientStock(): boolean {
    if (!this.selectedInsumoSacar) return false;
    const cantidad = this.sacarInsumoForm.get('cantidad')?.value || 0;
    return cantidad <= this.selectedInsumoSacar.stock;
  }

  onSubmitSacar() {
    if (this.sacarInsumoForm.invalid) {
      Object.keys(this.sacarInsumoForm.controls).forEach(key => {
        this.sacarInsumoForm.get(key)?.markAsTouched();
      });
      return;
    }

    if (!this.selectedInsumoSacar) return;

    const cantidad = this.sacarInsumoForm.get('cantidad')?.value;

    if (cantidad > this.selectedInsumoSacar.stock) {
      Swal.fire({
        icon: 'error',
        title: 'Stock insuficiente',
        text: `No hay suficiente stock. Stock actual: ${this.selectedInsumoSacar.stock}`,
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    Swal.fire({
      icon: 'question',
      title: '¿Confirmar salida de insumo?',
      html: `
        <p><strong>Insumo:</strong> ${this.selectedInsumoSacar.nombre}</p>
        <p><strong>Cantidad a sacar:</strong> ${cantidad}</p>
        <p><strong>Stock actual:</strong> ${this.selectedInsumoSacar.stock}</p>
        <p><strong>Stock resultante:</strong> ${this.selectedInsumoSacar.stock - cantidad}</p>
      `,
      showCancelButton: true,
      confirmButtonColor: '#3b82f6',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, confirmar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.procesarSalidaInsumo(cantidad);
      }
    });
  }

  procesarSalidaInsumo(cantidad: number) {
    if (!this.selectedInsumoSacar || !this.selectedInsumoSacar.idInsumo) {
      console.error('No hay insumo seleccionado o no tiene ID');
      return;
    }

    const insumoId: number = this.selectedInsumoSacar.idInsumo;
    const insumoNombre: string = this.selectedInsumoSacar.nombre;

    this.insumosService.sacarInsumo(insumoId, cantidad).subscribe({
      next: (response) => {
        console.log('Insumo actualizado:', response);
        
        Swal.fire({
          icon: 'success',
          title: 'Salida registrada',
          text: `Se sacaron ${cantidad} unidades del insumo ${insumoNombre}`,
          confirmButtonColor: '#3b82f6'
        });

        this.closeSacarModal();
        this.loadInsumos();
      },
      error: (error) => {
        console.error('Error al sacar insumo:', error);
        
        Swal.fire({
          icon: 'error',
          title: 'Error al registrar salida',
          text: error.error?.message || 'Ocurrió un error al intentar sacar el insumo',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }
}