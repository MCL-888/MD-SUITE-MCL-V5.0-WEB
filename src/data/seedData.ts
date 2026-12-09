import {ClientRecord, ClientStatus, OrderRecord, PartCategory, PartRecord, PriceTier, VisitLog} from '../types/mdsuite';

const RUTAS = [
  'Tuxtla Centro',
  'Tuxtla Poniente',
  'Tuxtla Oriente',
  'San Cristóbal',
  'Comitán',
  'Tapachula',
  'Villaflores',
  'Chiapa de Corzo',
];

const CIUDADES = [
  'Tuxtla Gutiérrez',
  'Tuxtla Gutiérrez',
  'Tuxtla Gutiérrez',
  'San Cristóbal de las Casas',
  'Comitán de Domínguez',
  'Tapachula',
  'Villaflores',
  'Chiapa de Corzo',
];

const PREFIJOS_NEGOCIO = [
  'Refaccionaria',
  'Autopartes',
  'Taller Mecánico',
  'Servicio Automotriz',
  'Frenos y Suspensiones',
  'Multiservicios',
  'Distribuidora',
  'Flotillas',
  'Rectificadora',
];

const NOMBRES_NEGOCIO = [
  'El Volante',
  'Los Altos',
  'San Marcos',
  'Del Sur',
  'La Central',
  'Grijalva',
  'Sumidero',
  'Cañón',
  'Progreso',
  'Independencia',
  'Santa Elena',
  'Las Torres',
  'La Patria',
  'Soconusco',
  'Frailesca',
  'Montebello',
  'Palenque',
  'Reforma',
  'Bonampak',
  'Maya',
  'Jaguar',
];

const CONTACTOS = [
  'Carlos Hernández',
  'María López',
  'José Aguilar',
  'Luis Gómez',
  'Rosa Pérez',
  'Fernando Cruz',
  'Jorge Morales',
  'Patricia Ruiz',
  'Ricardo Vázquez',
  'Miguel Domínguez',
  'Elena Castillo',
  'Raúl Mendoza',
  'Sofía Ramírez',
  'Héctor Jiménez',
];

export const CLIENTES_INICIALES: ClientRecord[] = Array.from({length: 63}, (_, idx) => {
  const n = idx + 1;
  const routeIdx = idx % RUTAS.length;
  const prefix = PREFIJOS_NEGOCIO[idx % PREFIJOS_NEGOCIO.length];
  const suffix = NOMBRES_NEGOCIO[(idx * 3) % NOMBRES_NEGOCIO.length];
  const estatusPool: ClientStatus[] = ['Activo', 'MDVOR', 'Activo', 'Crédito', 'En Riesgo', 'MDVOR', 'Activo'];
  const estatus = estatusPool[idx % estatusPool.length];
  const listaPool: PriceTier[] = ['Mayorista', 'MDVOR', 'Taller', 'Taller', 'Público'];
  const listaPrecio = estatus === 'MDVOR' ? 'MDVOR' : listaPool[idx % listaPool.length];
  const limiteCredito = listaPrecio === 'Mayorista' || estatus === 'MDVOR' ? 45000 + (idx % 5) * 15000 : 18000 + (idx % 4) * 7000;
  const metaMes = listaPrecio === 'Mayorista' || estatus === 'MDVOR' ? 35000 + (idx % 6) * 8000 : 14000 + (idx % 5) * 3500;
  const compraMes =
    estatus === 'En Riesgo'
      ? Math.round(metaMes * 0.28)
      : estatus === 'MDVOR'
        ? Math.round(metaMes * (0.85 + (idx % 4) * 0.09))
        : Math.round(metaMes * (0.52 + (idx % 5) * 0.11));
  const saldo =
    estatus === 'En Riesgo'
      ? Math.round(limiteCredito * 0.88)
      : estatus === 'Crédito'
        ? Math.round(limiteCredito * 0.54)
        : Math.round(limiteCredito * ((idx % 4) * 0.14));
  const day = String(1 + ((idx * 2) % 27)).padStart(2, '0');
  const month = estatus === 'En Riesgo' ? '11' : '12';
  const phoneNum = `961${String(1200000 + idx * 17321).slice(0, 7)}`;
  const code = `MD-C${String(n).padStart(3, '0')}`;

  return {
    id: `cli-${n}`,
    codigo: code,
    nombre: `${prefix} ${suffix}${n > 21 ? ` #${Math.ceil(n / 21)}` : ''}`,
    contacto: CONTACTOS[idx % CONTACTOS.length],
    telefono: phoneNum,
    rfc: `MD${String.fromCharCode(65 + (idx % 20))}${String.fromCharCode(65 + ((idx * 3) % 20))}85010${String(idx % 9)}A1`,
    ruta: RUTAS[routeIdx],
    ciudad: CIUDADES[routeIdx],
    estatus,
    listaPrecio,
    limiteCredito,
    saldo,
    compraMes,
    metaMes,
    ultimaCompra: `2026-${month}-${day}`,
    notas: estatus === 'MDVOR' ? 'Cliente estratégico MDVOR con frecuencia semanal.' : '',
  };
});

interface RawPartSeed {
  sku: string;
  oem: string;
  descripcion: string;
  marca: string;
  categoria: PartCategory;
  aplicacion: string;
  stock: number;
  stockMin: number;
  costo: number;
  mdvor?: boolean;
}

const RAW_PARTS: RawPartSeed[] = [
  {sku: 'MD-FR-1042', oem: '41060-1FC0A', descripcion: 'Juego Balatas Cerámicas Delanteras', marca: 'Brembo', categoria: 'Frenos', aplicacion: 'Nissan Versa / March 12-23', stock: 34, stockMin: 10, costo: 420, mdvor: true},
  {sku: 'MD-FR-1088', oem: 'D1060-3TA0B', descripcion: 'Disco de Freno Ventilado Delantero (Par)', marca: 'Brembo', categoria: 'Frenos', aplicacion: 'Nissan Sentra / Altima 13-21', stock: 18, stockMin: 8, costo: 890, mdvor: true},
  {sku: 'MD-FR-2110', oem: '13412810', descripcion: 'Balata Trasera Semi-Metálica', marca: 'Wagner', categoria: 'Frenos', aplicacion: 'Chevrolet Aveo / Beat 18-24', stock: 6, stockMin: 10, costo: 285},
  {sku: 'MD-FR-2245', oem: '04465-0K240', descripcion: 'Juego Balatas Heavy Duty Delanteras', marca: 'Raybestos', categoria: 'Frenos', aplicacion: 'Toyota Hilux 16-24', stock: 22, stockMin: 6, costo: 640, mdvor: true},
  {sku: 'MD-SU-3012', oem: '54302-3SG0A', descripcion: 'Amortiguador Delantero Gas Presurizado', marca: 'Monroe', categoria: 'Suspensión', aplicacion: 'Nissan Sentra B17 13-19', stock: 16, stockMin: 6, costo: 760, mdvor: true},
  {sku: 'MD-SU-3044', oem: '95479102', descripcion: 'Horquilla Inferior Completa c/ Rótula', marca: 'SYD', categoria: 'Suspensión', aplicacion: 'Chevrolet Spark / Beat 13-22', stock: 9, stockMin: 5, costo: 680},
  {sku: 'MD-SU-3109', oem: '48510-0K270', descripcion: 'Amortiguador Reforzado 4x4', marca: 'KYB', categoria: 'Suspensión', aplicacion: 'Toyota Hilux / Tacoma 16-24', stock: 4, stockMin: 6, costo: 1120, mdvor: true},
  {sku: 'MD-SU-3180', oem: '1K0-407-365', descripcion: 'Rótula Inferior de Suspensión', marca: 'MOOG', categoria: 'Suspensión', aplicacion: 'VW Jetta A6 / Vento 11-22', stock: 28, stockMin: 8, costo: 245},
  {sku: 'MD-MO-4001', oem: '15208-65F0A', descripcion: 'Kit Afinación Mayor 4 Cil. Sintético', marca: 'Gonher', categoria: 'Motor', aplicacion: 'Nissan NP300 / Urvan 2.5L', stock: 45, stockMin: 12, costo: 510, mdvor: true},
  {sku: 'MD-MO-4035', oem: '22401-1KT1B', descripcion: 'Juego 4 Bujías Iridio Laser', marca: 'NGK', categoria: 'Motor', aplicacion: 'Nissan Versa / Kicks / Sentra', stock: 52, stockMin: 16, costo: 495, mdvor: true},
  {sku: 'MD-MO-4092', oem: '13028-ED000', descripcion: 'Kit Cadena de Distribución Completo', marca: 'Cloyes', categoria: 'Motor', aplicacion: 'Nissan Tiida / Versa 1.6L / 1.8L', stock: 7, stockMin: 4, costo: 1650},
  {sku: 'MD-MO-4120', oem: '25192709', descripcion: 'Bomba de Agua Aluminio Alta Eficiencia', marca: 'Gates', categoria: 'Motor', aplicacion: 'Chevrolet Aveo / Cruze 1.6L / 1.8L', stock: 14, stockMin: 5, costo: 590},
  {sku: 'MD-MO-4178', oem: '06H-103-495', descripcion: 'Banda de Accesorios Poli-V 6PK', marca: 'Gates', categoria: 'Motor', aplicacion: 'VW Vento / Polo / Gol 1.6L', stock: 31, stockMin: 10, costo: 195},
  {sku: 'MD-EL-5011', oem: '22448-JA00C', descripcion: 'Bobina de Encendido Individual OEM', marca: 'Bosch', categoria: 'Eléctrico', aplicacion: 'Nissan Altima / Rogue / X-Trail', stock: 24, stockMin: 8, costo: 430, mdvor: true},
  {sku: 'MD-EL-5040', oem: '0986-041-250', descripcion: 'Alternador 110A Nuevo Completo', marca: 'Valeo', categoria: 'Eléctrico', aplicacion: 'VW Jetta / Vento 14-22', stock: 5, stockMin: 3, costo: 2480},
  {sku: 'MD-EL-5088', oem: '13580-48G00', descripcion: 'Sensor de Posición Cigüeñal (CKP)', marca: 'Bosch', categoria: 'Eléctrico', aplicacion: 'Chevrolet Aveo / Spark 12-20', stock: 19, stockMin: 6, costo: 310},
  {sku: 'MD-EL-5122', oem: '42-800', descripcion: 'Acumulador 12V 650CCA AGM', marca: 'ACDelco', categoria: 'Eléctrico', aplicacion: 'Uso General SUV / Pick-Up', stock: 11, stockMin: 4, costo: 1890, mdvor: true},
  {sku: 'MD-FI-6004', oem: 'GP-58', descripcion: 'Filtro de Aceite Blindado Rosca 3/4', marca: 'Gonher', categoria: 'Filtros', aplicacion: 'Múltiples Nissan / Toyota / VW', stock: 120, stockMin: 30, costo: 58, mdvor: true},
  {sku: 'MD-FI-6021', oem: 'GA-402', descripcion: 'Filtro de Aire Panel Celulosa', marca: 'Gonher', categoria: 'Filtros', aplicacion: 'Nissan NP300 Frontier 16-24', stock: 38, stockMin: 12, costo: 145},
  {sku: 'MD-FI-6055', oem: 'GG-180', descripcion: 'Filtro de Combustible Alta Presión', marca: 'Mann Filter', categoria: 'Filtros', aplicacion: 'VW Amarok / Transporter TDI', stock: 15, stockMin: 6, costo: 340},
  {sku: 'MD-FI-6090', oem: 'CUK-2450', descripcion: 'Filtro de Cabina Carbón Activado', marca: 'Mann Filter', categoria: 'Filtros', aplicacion: 'Toyota Corolla / Hilux / RAV4', stock: 27, stockMin: 8, costo: 185},
  {sku: 'MD-TR-7008', oem: '622-3122-00', descripcion: 'Kit de Clutch (Plato, Disco y Collarín)', marca: 'LUK', categoria: 'Transmisión', aplicacion: 'Nissan NP300 D23 2.5L 16-24', stock: 8, stockMin: 3, costo: 2650, mdvor: true},
  {sku: 'MD-TR-7033', oem: 'VKBA-3643', descripcion: 'Maza y Balero Rueda Delantera ABS', marca: 'SKF', categoria: 'Transmisión', aplicacion: 'VW Vento / Polo / Ibiza 14-23', stock: 12, stockMin: 4, costo: 790},
  {sku: 'MD-TR-7071', oem: '39100-3RC0A', descripcion: 'Flecha Homocinética Completa L/Derecho', marca: 'GSP', categoria: 'Transmisión', aplicacion: 'Nissan Versa 12-19 Estándar', stock: 6, stockMin: 4, costo: 1180},
  {sku: 'MD-TR-7105', oem: 'ATF-CVT-4L', descripcion: 'Aceite Transmisión CVT NS-3 (Garrafa 4L)', marca: 'ACDelco', categoria: 'Transmisión', aplicacion: 'Nissan Versa / Sentra / X-Trail CVT', stock: 29, stockMin: 10, costo: 620, mdvor: true},
  {sku: 'MD-SU-3210', oem: '48530-09K10', descripcion: 'Base Amortiguador con Balero', marca: 'KYB', categoria: 'Suspensión', aplicacion: 'Toyota Yaris / Corolla 14-22', stock: 17, stockMin: 6, costo: 340},
  {sku: 'MD-FR-2301', oem: '58101-1RA00', descripcion: 'Juego Balatas Cerámicas Traseras', marca: 'Brembo', categoria: 'Frenos', aplicacion: 'Hyundai Accent / Kia Rio 18-24', stock: 21, stockMin: 6, costo: 460},
  {sku: 'MD-EL-5190', oem: '96476983', descripcion: 'Módulo Bomba de Gasolina Completa', marca: 'Bosch', categoria: 'Eléctrico', aplicacion: 'Chevrolet Aveo NG 18-23', stock: 3, stockMin: 4, costo: 1540},
];

export const REFACCIONES_INICIALES: PartRecord[] = RAW_PARTS.map((p, idx) => ({
  id: `part-${idx + 1}`,
  sku: p.sku,
  oem: p.oem,
  descripcion: p.descripcion,
  marca: p.marca,
  categoria: p.categoria,
  aplicacion: p.aplicacion,
  stock: p.stock,
  stockMin: p.stockMin,
  costo: p.costo,
  precioMayorista: Math.round(p.costo * 1.28),
  precioTaller: Math.round(p.costo * 1.42),
  precioPublico: Math.round(p.costo * 1.65),
  mdvor: Boolean(p.mdvor),
}));

export const PEDIDOS_INICIALES: OrderRecord[] = [
  {
    id: 'ord-101',
    folio: 'MD-2612-001',
    fecha: '2026-12-09',
    clienteId: 'cli-2',
    clienteNombre: CLIENTES_INICIALES[1].nombre,
    listaPrecio: 'MDVOR',
    items: [
      {
        partId: 'part-1',
        sku: REFACCIONES_INICIALES[0].sku,
        descripcion: REFACCIONES_INICIALES[0].descripcion,
        marca: REFACCIONES_INICIALES[0].marca,
        cantidad: 6,
        precioUnitario: REFACCIONES_INICIALES[0].precioMayorista,
      },
      {
        partId: 'part-18',
        sku: REFACCIONES_INICIALES[17].sku,
        descripcion: REFACCIONES_INICIALES[17].descripcion,
        marca: REFACCIONES_INICIALES[17].marca,
        cantidad: 24,
        precioUnitario: REFACCIONES_INICIALES[17].precioMayorista,
      },
    ],
    descuentoPct: 5,
    aplicaIva: true,
    subtotal: 5004,
    descuento: 250.2,
    iva: 760.61,
    total: 5514.41,
    estatus: 'Confirmado',
    notas: 'Entrega en ruta vespertina con factura electrónica.',
  },
  {
    id: 'ord-102',
    folio: 'MD-2612-002',
    fecha: '2026-12-08',
    clienteId: 'cli-6',
    clienteNombre: CLIENTES_INICIALES[5].nombre,
    listaPrecio: 'MDVOR',
    items: [
      {
        partId: 'part-22',
        sku: REFACCIONES_INICIALES[21].sku,
        descripcion: REFACCIONES_INICIALES[21].descripcion,
        marca: REFACCIONES_INICIALES[21].marca,
        cantidad: 2,
        precioUnitario: REFACCIONES_INICIALES[21].precioMayorista,
      },
    ],
    descuentoPct: 0,
    aplicaIva: true,
    subtotal: 6784,
    descuento: 0,
    iva: 1085.44,
    total: 7869.44,
    estatus: 'Surtiendo',
    notas: 'Urgente mostrador.',
  },
  {
    id: 'ord-103',
    folio: 'MD-2612-003',
    fecha: '2026-12-07',
    clienteId: 'cli-3',
    clienteNombre: CLIENTES_INICIALES[2].nombre,
    listaPrecio: 'Taller',
    items: [
      {
        partId: 'part-9',
        sku: REFACCIONES_INICIALES[8].sku,
        descripcion: REFACCIONES_INICIALES[8].descripcion,
        marca: REFACCIONES_INICIALES[8].marca,
        cantidad: 4,
        precioUnitario: REFACCIONES_INICIALES[8].precioTaller,
      },
    ],
    descuentoPct: 0,
    aplicaIva: true,
    subtotal: 2896,
    descuento: 0,
    iva: 463.36,
    total: 3359.36,
    estatus: 'Entregado',
    notas: 'Pagado contra entrega.',
  },
];

export const VISITAS_INICIALES: VisitLog[] = [
  {
    id: 'vis-1',
    fecha: '2026-12-09 10:15',
    clienteId: 'cli-2',
    clienteNombre: CLIENTES_INICIALES[1].nombre,
    tipo: 'Visita',
    nota: 'Revisión de stock de balatas y filtros MDVOR. Se levantó pedido MD-2612-001.',
  },
  {
    id: 'vis-2',
    fecha: '2026-12-08 16:40',
    clienteId: 'cli-5',
    clienteNombre: CLIENTES_INICIALES[4].nombre,
    tipo: 'Cobranza',
    nota: 'Abono parcial recibido y compromiso de pago del resto el viernes.',
    montoCobrado: 4500,
  },
];
