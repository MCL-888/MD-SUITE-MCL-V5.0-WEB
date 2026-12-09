export type ThemeMode = 'light' | 'dark';

export type TabId =
  | 'inicio'
  | 'catalogo'
  | 'pedidos'
  | 'clientes'
  | 'mdvor'
  | 'herramientas';

export type ClientStatus = 'Activo' | 'MDVOR' | 'En Riesgo' | 'Crédito';
export type PriceTier = 'Mayorista' | 'Taller' | 'Público' | 'MDVOR';

export interface ClientRecord {
  id: string;
  codigo: string;
  nombre: string;
  contacto: string;
  telefono: string;
  rfc: string;
  ruta: string;
  ciudad: string;
  estatus: ClientStatus;
  listaPrecio: PriceTier;
  limiteCredito: number;
  saldo: number;
  compraMes: number;
  metaMes: number;
  ultimaCompra: string;
  notas?: string;
}

export type PartCategory =
  | 'Frenos'
  | 'Suspensión'
  | 'Motor'
  | 'Eléctrico'
  | 'Filtros'
  | 'Transmisión';

export interface PartRecord {
  id: string;
  sku: string;
  oem: string;
  descripcion: string;
  marca: string;
  categoria: PartCategory;
  aplicacion: string;
  stock: number;
  stockMin: number;
  costo: number;
  precioPublico: number;
  precioTaller: number;
  precioMayorista: number;
  mdvor: boolean;
}

export interface CartItem {
  partId: string;
  sku: string;
  descripcion: string;
  marca: string;
  cantidad: number;
  precioUnitario: number;
}

export type OrderStatus = 'Cotización' | 'Confirmado' | 'Surtiendo' | 'Entregado';

export interface OrderRecord {
  id: string;
  folio: string;
  fecha: string;
  clienteId: string;
  clienteNombre: string;
  listaPrecio: PriceTier;
  items: CartItem[];
  descuentoPct: number;
  aplicaIva: boolean;
  subtotal: number;
  descuento: number;
  iva: number;
  total: number;
  estatus: OrderStatus;
  notas: string;
}

export interface VisitLog {
  id: string;
  fecha: string;
  clienteId: string;
  clienteNombre: string;
  tipo: 'Visita' | 'Llamada' | 'Cobranza' | 'Entrega';
  nota: string;
  montoCobrado?: number;
}

export interface ActivatedLicense {
  fullName: string;
  email: string;
  username: string;
  key: string;
  pin: string;
  activatedAt: string;
}

export interface UserSession {
  username: string;
  displayName: string;
  role: 'Master' | 'Activado' | 'Demo';
  loggedInAt: number;
  demoExpiresAt?: number;
}
