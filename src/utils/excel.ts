import * as XLSX from 'xlsx';
import {ClientRecord, OrderRecord, PartRecord} from '../types/mdsuite';

export function exportClientsToExcel(clients: ClientRecord[]): void {
  const rows = clients.map((c) => ({
    Codigo: c.codigo,
    Nombre: c.nombre,
    Contacto: c.contacto,
    Telefono: c.telefono,
    RFC: c.rfc,
    Ruta: c.ruta,
    Ciudad: c.ciudad,
    Estatus: c.estatus,
    ListaPrecio: c.listaPrecio,
    LimiteCredito: c.limiteCredito,
    Saldo: c.saldo,
    CompraMes: c.compraMes,
    MetaMes: c.metaMes,
    UltimaCompra: c.ultimaCompra,
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Clientes');
  XLSX.writeFile(wb, `MD_Suite_Clientes_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportCatalogToExcel(parts: PartRecord[]): void {
  const rows = parts.map((p) => ({
    SKU: p.sku,
    OEM: p.oem,
    Descripcion: p.descripcion,
    Marca: p.marca,
    Categoria: p.categoria,
    Aplicacion: p.aplicacion,
    Stock: p.stock,
    StockMinimo: p.stockMin,
    Costo: p.costo,
    PrecioPublico: p.precioPublico,
    PrecioTaller: p.precioTaller,
    PrecioMayorista: p.precioMayorista,
    MDVOR: p.mdvor ? 'SI' : 'NO',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Refacciones');
  XLSX.writeFile(wb, `MD_Suite_Catalogo_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportOrderToExcel(order: OrderRecord): void {
  const headerRows = [
    {Campo: 'Folio', Valor: order.folio},
    {Campo: 'Fecha', Valor: order.fecha},
    {Campo: 'Cliente', Valor: order.clienteNombre},
    {Campo: 'Lista de Precio', Valor: order.listaPrecio},
    {Campo: 'Estatus', Valor: order.estatus},
    {Campo: 'Subtotal', Valor: order.subtotal},
    {Campo: 'Descuento', Valor: order.descuento},
    {Campo: 'IVA 16%', Valor: order.iva},
    {Campo: 'Total', Valor: order.total},
  ];
  const itemRows = order.items.map((it) => ({
    SKU: it.sku,
    Descripcion: it.descripcion,
    Marca: it.marca,
    Cantidad: it.cantidad,
    PrecioUnitario: it.precioUnitario,
    Importe: +(it.cantidad * it.precioUnitario).toFixed(2),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(itemRows), 'Partidas');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(headerRows), 'Resumen');
  XLSX.writeFile(wb, `${order.folio}_${order.clienteNombre.slice(0, 18).replace(/\s+/g, '_')}.xlsx`);
}

export function exportMdvReportToExcel(clients: ClientRecord[], orders: OrderRecord[]): void {
  const mdvorClients = clients.map((c) => ({
    Codigo: c.codigo,
    Cliente: c.nombre,
    Ruta: c.ruta,
    Estatus: c.estatus,
    CompraMes: c.compraMes,
    MetaMes: c.metaMes,
    CumplimientoPct: c.metaMes > 0 ? Math.round((c.compraMes / c.metaMes) * 100) : 0,
    Saldo: c.saldo,
    LimiteCredito: c.limiteCredito,
    Disponible: Math.max(0, c.limiteCredito - c.saldo),
  }));
  const ordersSheet = orders.map((o) => ({
    Folio: o.folio,
    Fecha: o.fecha,
    Cliente: o.clienteNombre,
    Lista: o.listaPrecio,
    Partidas: o.items.length,
    Total: o.total,
    Estatus: o.estatus,
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mdvorClients), 'Analisis_MDVOR');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ordersSheet), 'Pedidos');
  XLSX.writeFile(wb, `MD_Suite_MDVOR_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function parseExcelFile(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, {type: 'array'});
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const ws = wb.Sheets[firstSheet];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {defval: ''});
}
