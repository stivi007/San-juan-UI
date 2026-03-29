import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { ProductosService, Producto, CreateProductoDto, UpdateProductoDto } from '../../../services/productos.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule,FormsModule],
  templateUrl: './productos.component.html',
  styleUrl: './productos.component.scss'
})
export class ProductosComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  productos: Producto[] = [] ;
  isLoading = false;
  selectedProducto : Producto | null = null;
  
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
  
  // Opciones de nivel de stock
  nivelesStock = [
    { value: '', label: 'Todos los niveles' },
    { value: 'bajo', label: 'Stock Bajo (< 5)' },
    { value: 'medio', label: 'Stock Medio (5-9)' },
    { value: 'alto', label: 'Stock Alto (≥ 10)' }
  ];

  // Modal y formulario
  showModal = false;
  productoForm: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editingProductoId: number | null = null;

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
    private productosService: ProductosService,
    private fb: FormBuilder
  ) {
    this.productoForm = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: ['', [Validators.required, Validators.minLength(5)]],
      precioUnidad: ['', [Validators.required, Validators.min(0)]],
      stock: ['', [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadProductos();
  }

loadProductos() {
  this.isLoading = true;
  
  // Llamar al servicio con los filtros
  this.productosService.getAll(
    this.currentPage, 
    this.itemsPerPage,
    this.searchTerm,
    this.selectedNivelStock
  ).subscribe({
    next: (response) => {
      console.log('Respuesta del backend:', response);
      this.productos = response.data || [];
      this.totalItems = response.meta?.total || 0;
      this.totalPages = response.meta?.ultimaPagina || 1;
      this.currentPage = response.meta?.pagina || 1;
      this.isLoading = false;
      
      // Mostrar mensaje si hay filtros activos y no hay resultados
      if ((this.searchTerm || this.selectedNivelStock) && this.productos.length === 0) {
        Swal.fire({
          icon: 'info',
          title: 'Sin resultados',
          text: 'No se encontraron productos con los filtros aplicados',
          confirmButtonColor: '#3b82f6'
        });
      }
    },
    error: (error) => {
      console.error('Error al cargar productos:', error);
      this.isLoading = false;
      
      Swal.fire({
        icon: 'error',
        title: 'Error al cargar productos',
        text: error.error?.message || 'Ocurrió un error al intentar cargar los productos',
        confirmButtonColor: '#3b82f6',
        showCancelButton: true,
        confirmButtonText: 'Reintentar',
        cancelButtonText: 'Cancelar'
      }).then((result) => {
        if (result.isConfirmed) {
          this.loadProductos();
        }
      });
    }
  });
}

  // Métodos de paginación
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadProductos();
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
    this.loadProductos();
  }


  // Método para aplicar filtros
  applyFilters() {
    this.currentPage = 1; // Reiniciar a la primera página
    this.isFiltering = true;
    this.loadProductos();
  }

// Método para limpiar filtros
  clearFilters() {
    this.searchTerm = '';
    this.selectedNivelStock = '';
    this.isFiltering = false;
    this.currentPage = 1;
    this.loadProductos();
  }

// Método para detectar Enter en el input de búsqueda
  onSearchKeyup(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      this.applyFilters();
    }
  }

  // Método para detectar Enter en el input de búsqueda
// onSearchKeyup(event: KeyboardEvent) {
//   if (event.key === 'Enter') {
//     this.applyFilters();
//   }
// }

// AGREGAR ESTE MÉTODO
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

  // getProductoById(producto: Producto) {
  //   if (!producto.idProducto) return;
  //   this.isLoading = true;
  //   this.showModal = true;
  //   this.productosService.getById(producto.idProducto).subscribe({
  //     next: (producto) => {
  //       this.selectedProducto = producto// Mostrar solo ese producto
  //       this.totalItems = 1;
  //       this.totalPages = 1;
  //       this.isLoading = false;
  //     },
  //     error: (error) => {
  //       this.isLoading = false;
  //       Swal.fire({
  //         icon: 'error',
  //         title: 'Producto no encontrado',
  //         text: error.error?.message || 'No se pudo encontrar el producto'
  //       });
  //     }
  //   });
  // }

  editProducto(producto: Producto) {
    this.isEditMode = true;
    this.editingProductoId = producto.idProducto || null;
    this.showModal = true;

    this.productoForm.patchValue({
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precioUnidad: producto.precioUnidad,
      stock: producto.stock
    });
  }

  deleteProducto(producto: Producto) {
    Swal.fire({
      icon: 'warning',
      title: '¿Eliminar producto?',
      text: `¿Estás seguro de eliminar "${producto.nombre}"? Esta acción no se puede deshacer.`,
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed && producto.idProducto) {
        this.productosService.delete(producto.idProducto).subscribe({
          next: () => {
            Swal.fire({
              icon: 'success',
              title: 'Eliminado',
              text: 'El producto ha sido eliminado exitosamente',
              timer: 2000,
              showConfirmButton: false
            });
            this.loadProductos();
          },
          error: (error) => {
            console.error('Error al eliminar producto:', error);
            Swal.fire({
              icon: 'error',
              title: 'Error al eliminar',
              text: error.error?.message || 'Ocurrió un error al intentar eliminar el producto',
              confirmButtonColor: '#3b82f6'
            });
          }
        });
      }
    });
  }

  addProducto() {
    this.isEditMode = false;
    this.editingProductoId = null;
    this.showModal = true;
    this.productoForm.reset();
  }

  closeModal() {
    this.showModal = false;
    this.productoForm.reset();
    this.isEditMode = false;
    this.editingProductoId = null;
  }

  onSubmit() {
    if (this.productoForm.invalid) {
      Object.keys(this.productoForm.controls).forEach(key => {
        this.productoForm.get(key)?.markAsTouched();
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
    const formValue = this.productoForm.value;

    if (this.isEditMode && this.editingProductoId) {
      // Actualizar producto
      const updateData: UpdateProductoDto = {
        nombre: formValue.nombre,
        descripcion: formValue.descripcion,
        precioUnidad: parseFloat(formValue.precioUnidad),
        stock: parseInt(formValue.stock)
      };

      this.productosService.update(this.editingProductoId, updateData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Producto actualizado!',
            text: 'El producto ha sido actualizado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadProductos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al actualizar producto:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al actualizar producto',
            text: error.error?.message || 'Ocurrió un error al intentar actualizar el producto',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    } else {
      // Crear nuevo producto
      const newProducto: CreateProductoDto = {
        nombre: formValue.nombre,
        descripcion: formValue.descripcion,
        precioUnidad: parseFloat(formValue.precioUnidad),
        stock: parseInt(formValue.stock)
      };

      this.productosService.create(newProducto).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          this.closeModal();
          
          Swal.fire({
            icon: 'success',
            title: '¡Producto creado!',
            text: 'El producto ha sido registrado exitosamente',
            timer: 2000,
            showConfirmButton: false
          });
          
          this.loadProductos();
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error al crear producto:', error);
          
          Swal.fire({
            icon: 'error',
            title: 'Error al crear producto',
            text: error.error?.message || 'Ocurrió un error al intentar crear el producto',
            confirmButtonColor: '#3b82f6'
          });
        }
      });
    }
  }
}