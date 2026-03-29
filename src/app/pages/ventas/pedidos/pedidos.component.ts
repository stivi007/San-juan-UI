import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { FormsModule } from '@angular/forms'; // ← AGREGAR
import { Router } from '@angular/router';
import { AuthService, User } from '../../../auth/services/auth.service';
import { PedidosService, Pedido, CreatePedidoDto, ItemPedido } from '../../../services/pedido.service';
import { ClientesService, Cliente } from '../../../services/clientes.service';
import { ProductosService, Producto } from '../../../services/productos.service';
import { MenuItem } from '../../../models/menu-item.model';
import { SweetAlert2Module } from '@sweetalert2/ngx-sweetalert2';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [CommonModule, SweetAlert2Module, ReactiveFormsModule,FormsModule],
  templateUrl: './pedidos.component.html',
  styleUrl: './pedidos.component.scss'
})
export class PedidosComponent implements OnInit {
  currentUser: User | null = null;
  menuItems: MenuItem[] = [];
  isSidebarCollapsed = false;
  expandedMenus: { [key: string]: boolean } = {};
  pedidos: Pedido[] = [];
  isLoading = false;
  
  // Paginación
  currentPage: number = 1;
  itemsPerPage: number = 5;
  totalItems: number = 0;
  totalPages: number = 0;
  Math = Math;

  // NUEVAS PROPIEDADES PARA FILTRADO
  searchCliente: string = '';
  selectedEstado: string = '';
  isFiltering: boolean = false;
  
  // Opciones de estado
  estadosPedido = [
    { value: '', label: 'Todos los estados' },
    { value: 'PENDIENTE', label: 'Pendiente' },
    { value: 'COMPLETADO', label: 'Completado' },
    
  ];

  // Modal crear pedido
  showModal = false;
  pedidoForm: FormGroup;
  isSubmitting = false;
  
  // Clientes para autocomplete
  clientes: Cliente[] = [];
  filteredClientes: Cliente[] = [];
  showClientesDropdown = false;
  selectedCliente: Cliente | null = null;

  // Productos para agregar items
  productos: Producto[] = [];
  filteredProductos: Producto[] = [];
  showProductosDropdown = false;

  // Modal detalle pedido
  showDetailModal = false;
  selectedPedido: Pedido | null = null;
  isLoadingDetail = false;

  // Modal cambiar estado
  showEstadoModal = false;
  estadoForm: FormGroup;
  pedidoEstado: Pedido | null = null;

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
    private pedidosService: PedidosService,
    private clientesService: ClientesService,
    private productosService: ProductosService,
    private fb: FormBuilder
  ) {
    this.pedidoForm = this.fb.group({
      clienteSearch: ['', Validators.required],
      idCliente: ['', Validators.required],
      descripcion: ['', [Validators.required, Validators.minLength(10)]],
      items: this.fb.array([], Validators.required),
      productoSearch: ['']
    });

    this.estadoForm = this.fb.group({
      estado: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.filterMenuByRole();
    });
    this.loadPedidos();
    this.loadClientes();
    this.loadProductos();
  }

  get items(): FormArray {
    return this.pedidoForm.get('items') as FormArray;
  }

  loadClientes() {
    this.clientesService.getAll(1, 1000).subscribe({
      next: (response) => {
        this.clientes = response.data;
        this.filteredClientes = response.data;
      },
      error: (error) => {
        console.error('Error al cargar clientes:', error);
      }
    });
  }

  loadProductos() {
    this.productosService.getAll(1, 1000).subscribe({
      next: (response) => {
        this.productos = response.data.filter(p => p.disponible && p.stock > 0);
        this.filteredProductos = this.productos;
      },
      error: (error) => {
        console.error('Error al cargar productos:', error);
      }
    });
  }

  loadPedidos() {
    this.isLoading = true;
    
    // Llamar al servicio con los filtros
    this.pedidosService.getAll(
      this.currentPage, 
      this.itemsPerPage,
      this.searchCliente,
      this.selectedEstado
    ).subscribe({
      next: (response) => {
        console.log('Respuesta del backend:', response);
        this.pedidos = response.data || [];
        this.totalItems = response.meta?.total || 0;
        this.totalPages = response.meta?.ultimaPagina || 1;
        this.currentPage = response.meta?.pagina || 1;
        this.isLoading = false;
        
        // Mostrar mensaje si hay filtros activos y no hay resultados
        if ((this.searchCliente || this.selectedEstado) && this.pedidos.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'Sin resultados',
            text: 'No se encontraron pedidos con los filtros aplicados',
            confirmButtonColor: '#3b82f6'
          });
        }
      },
      error: (error) => {
        console.error('Error al cargar pedidos:', error);
        this.isLoading = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar pedidos',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los pedidos',
          confirmButtonColor: '#3b82f6',
          showCancelButton: true,
          confirmButtonText: 'Reintentar',
          cancelButtonText: 'Cancelar'
        }).then((result) => {
          if (result.isConfirmed) {
            this.loadPedidos();
          }
        });
      }
    });
  }

  // Autocomplete de clientes
  onClienteSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    const searchTerm = input.value.toLowerCase();
    
    if (searchTerm === '') {
      this.filteredClientes = this.clientes;
    } else {
      this.filteredClientes = this.clientes.filter(cliente =>
        cliente.nombre.toLowerCase().includes(searchTerm)
      );
    }
    
    this.showClientesDropdown = true;
  }

  selectCliente(cliente: Cliente) {
    this.selectedCliente = cliente;
    this.pedidoForm.patchValue({
      clienteSearch: cliente.nombre,
      idCliente: cliente.idCliente
    });
    this.showClientesDropdown = false;
  }

  onClienteFocus() {
    this.showClientesDropdown = true;
  }

  // Manejo de productos
  onProductoSearch(event: Event) {
    const input = event.target as HTMLInputElement;
    const searchTerm = input.value.toLowerCase();
    
    if (searchTerm === '') {
      this.filteredProductos = this.productos;
    } else {
      this.filteredProductos = this.productos.filter(producto =>
        producto.nombre.toLowerCase().includes(searchTerm)
      );
    }
    
    this.showProductosDropdown = true;
  }

  onProductoFocus() {
    this.showProductosDropdown = true;
  }

  addProductoToItems(producto: Producto) {
    // Verificar si el producto ya está en la lista
    const existingIndex = this.items.controls.findIndex(
      item => item.value.idProducto === producto.idProducto
    );

    if (existingIndex !== -1) {
      Swal.fire({
        icon: 'warning',
        title: 'Producto duplicado',
        text: 'Este producto ya está en la lista. Puedes modificar la cantidad.',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    const itemGroup = this.fb.group({
      idProducto: [producto.idProducto, Validators.required],
      nombreProducto: [producto.nombre],
      precio: [producto.precioUnidad, [Validators.required, Validators.min(0)]],
      cantidad: [1, [Validators.required, Validators.min(1), Validators.max(producto.stock)]],
      stockDisponible: [producto.stock]
    });

    this.items.push(itemGroup);
    this.pedidoForm.patchValue({ productoSearch: '' });
    this.showProductosDropdown = false;
  }

  removeItem(index: number) {
    this.items.removeAt(index);
  }

  getItemTotal(index: number): number {
    const item = this.items.at(index).value;
    return item.precio * item.cantidad;
  }

  getTotalPedido(): number {
    let total = 0;
    for (let i = 0; i < this.items.length; i++) {
      total += this.getItemTotal(i);
    }
    return total;
  }

  // Métodos de paginación
  changePage(page: number) {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadPedidos();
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
    this.loadPedidos();
  }


    // Método para aplicar filtros
  applyFilters() {
    this.currentPage = 1; // Reiniciar a la primera página
    this.isFiltering = true;
    this.loadPedidos();
  }

  // Método para limpiar filtros
  clearFilters() {
    this.searchCliente = '';
    this.selectedEstado = '';
    this.isFiltering = false;
    this.currentPage = 1;
    this.loadPedidos();
  }

  // Método para detectar Enter en el input de búsqueda
  onSearchKeyup(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      this.applyFilters();
    }
  }

  // Método para obtener el label del estado
  getEstadoLabel(value: string): string {
    const estado = this.estadosPedido.find(e => e.value === value);
    return estado ? estado.label : value;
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

  viewPedido(pedido: Pedido) {
    if (!pedido.idPedido) return;
    
    this.isLoadingDetail = true;
    this.showDetailModal = true;
    
    this.pedidosService.getById(pedido.idPedido).subscribe({
      next: (data) => {
        this.selectedPedido = data;
        this.isLoadingDetail = false;
      },
      error: (error) => {
        console.error('Error al cargar detalles del pedido:', error);
        this.isLoadingDetail = false;
        this.showDetailModal = false;
        
        Swal.fire({
          icon: 'error',
          title: 'Error al cargar detalles',
          text: error.error?.message || 'Ocurrió un error al intentar cargar los detalles del pedido',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  changeEstado(pedido: Pedido) {
    this.pedidoEstado = pedido;
    this.estadoForm.patchValue({
      estado: pedido.estado || 'PENDIENTE'
    });
    this.showEstadoModal = true;
  }

  addPedido() {
    this.showModal = true;
    this.pedidoForm.reset();
    this.items.clear();
    this.selectedCliente = null;
  }

  closeModal() {
    this.showModal = false;
    this.pedidoForm.reset();
    this.items.clear();
    this.selectedCliente = null;
    this.showClientesDropdown = false;
    this.showProductosDropdown = false;
  }

  closeDetailModal() {
    this.showDetailModal = false;
    this.selectedPedido = null;
  }

  closeEstadoModal() {
    this.showEstadoModal = false;
    this.estadoForm.reset();
    this.pedidoEstado = null;
  }

  onSubmit() {
    if (this.pedidoForm.invalid || this.items.length === 0) {
      Object.keys(this.pedidoForm.controls).forEach(key => {
        this.pedidoForm.get(key)?.markAsTouched();
      });

      if (this.items.length === 0) {
        Swal.fire({
          icon: 'warning',
          title: 'Pedido vacío',
          text: 'Debes agregar al menos un producto al pedido',
          confirmButtonColor: '#3b82f6'
        });
        return;
      }
      
      Swal.fire({
        icon: 'warning',
        title: 'Formulario incompleto',
        text: 'Por favor completa todos los campos requeridos',
        confirmButtonColor: '#3b82f6'
      });
      return;
    }

    this.isSubmitting = true;
    const formValue = this.pedidoForm.value;

    const newPedido: CreatePedidoDto = {
      idCliente: formValue.idCliente,
      descripcion: formValue.descripcion,
      items: this.items.value.map((item: any) => ({
        idProducto: item.idProducto,
        precio: parseFloat(item.precio),
        cantidad: parseInt(item.cantidad)
      }))
    };

    this.pedidosService.create(newPedido).subscribe({
      next: (response) => {
        this.isSubmitting = false;
        this.closeModal();
        
        Swal.fire({
          icon: 'success',
          title: '¡Pedido creado!',
          text: 'El pedido ha sido registrado exitosamente',
          timer: 2000,
          showConfirmButton: false
        });
        
        this.loadPedidos();
      },
      error: (error) => {
        this.isSubmitting = false;
        console.error('Error al crear pedido:', error);
        
        Swal.fire({
          icon: 'error',
          title: 'Error al crear pedido',
          text: error.error?.message || 'Ocurrió un error al intentar crear el pedido',
          confirmButtonColor: '#3b82f6'
        });
      }
    });
  }

  onSubmitEstado() {
    if (this.estadoForm.invalid || !this.pedidoEstado?.idPedido) {
      return;
    }

    const newEstado = this.estadoForm.value.estado;

    this.pedidosService.updateEstado(this.pedidoEstado.idPedido, { estado: newEstado }).subscribe({
      next: () => {
        this.closeEstadoModal();
        
        Swal.fire({
          icon: 'success',
          title: '¡Estado actualizado!',
          text: 'El estado del pedido ha sido actualizado exitosamente',
          timer: 2000,
          showConfirmButton: false
        });
        
        this.loadPedidos();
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

  getEstadoBadgeClass(estado: string): string {
    const estadoUpper = estado?.toUpperCase();
    switch (estadoUpper) {
      case 'PENDIENTE':
        return 'badge-warning';
      case 'EN_PROCESO':
        return 'badge-info';
      case 'COMPLETADO':
        return 'badge-success';
      case 'CANCELADO':
        return 'badge-danger';
      default:
        return 'badge-secondary';
    }
  }

  getEstadoLabels(estado: string): string {
    const estadoUpper = estado?.toUpperCase();
    switch (estadoUpper) {
      case 'PENDIENTE':
        return 'Pendiente';
      case 'EN_PROCESO':
        return 'En Proceso';
      case 'COMPLETADO':
        return 'Completado';
      case 'CANCELADO':
        return 'Cancelado';
      default:
        return estado;
    }
  }
}