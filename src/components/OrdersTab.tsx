import React, {useMemo, useState} from 'react';
import {CartItem, ClientRecord, OrderRecord, OrderStatus, PartRecord, PriceTier} from '../types/mdsuite';
import {exportOrderToExcel} from '../utils/excel';

interface OrdersTabProps {
  clients: ClientRecord[];
  parts: PartRecord[];
  orders: OrderRecord[];
  cart: CartItem[];
  selectedClientId: string;
  onSelectClientId: (id: string) => void;
  onUpdateCart: (items: CartItem[]) => void;
  onCreateOrder: (order: OrderRecord) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  showToast: (msg: string) => void;
}

const mxn = (n: number) =>
  n.toLocaleString('es-MX', {style: 'currency', currency: 'MXN', maximumFractionDigits: 2});

export function getPriceForTier(part: PartRecord, tier: PriceTier): number {
  if (tier === 'Mayorista' || tier === 'MDVOR') return part.precioMayorista;
  if (tier === 'Taller') return part.precioTaller;
  return part.precioPublico;
}

export const OrdersTab: React.FC<OrdersTabProps> = ({
  clients,
  parts,
  orders,
  cart,
  selectedClientId,
  onSelectClientId,
  onUpdateCart,
  onCreateOrder,
  onUpdateOrderStatus,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<'nuevo' | 'historial'>('nuevo');
  const [partSearch, setPartSearch] = useState('');
  const [descuentoPct, setDescuentoPct] = useState(0);
  const [aplicaIva, setAplicaIva] = useState(true);
  const [notas, setNotas] = useState('');
  const [estatusInicial, setEstatusInicial] = useState<OrderStatus>('Confirmado');

  const activeClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId],
  );

  const [tierOverride, setTierOverride] = useState<PriceTier | null>(null);
  const activeTier: PriceTier = tierOverride || activeClient?.listaPrecio || 'Mayorista';

  const matchingParts = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    if (!q) return parts.slice(0, 8);
    return parts
      .filter(
        (p) =>
          p.sku.toLowerCase().includes(q) ||
          p.oem.toLowerCase().includes(q) ||
          p.descripcion.toLowerCase().includes(q) ||
          p.aplicacion.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [parts, partSearch]);

  const totals = useMemo(() => {
    const subtotal = cart.reduce((acc, it) => acc + it.cantidad * it.precioUnitario, 0);
    const desc = subtotal * (Math.max(0, Math.min(40, descuentoPct)) / 100);
    const base = Math.max(0, subtotal - desc);
    const iva = aplicaIva ? base * 0.16 : 0;
    const total = base + iva;
    return {
      subtotal: +subtotal.toFixed(2),
      descuento: +desc.toFixed(2),
      iva: +iva.toFixed(2),
      total: +total.toFixed(2),
    };
  }, [cart, descuentoPct, aplicaIva]);

  const addPartToCart = (part: PartRecord) => {
    const unitPrice = getPriceForTier(part, activeTier);
    const existing = cart.find((c) => c.partId === part.id);
    if (existing) {
      onUpdateCart(
        cart.map((c) => (c.partId === part.id ? {...c, cantidad: c.cantidad + 1} : c)),
      );
    } else {
      onUpdateCart([
        ...cart,
        {
          partId: part.id,
          sku: part.sku,
          descripcion: part.descripcion,
          marca: part.marca,
          cantidad: 1,
          precioUnitario: unitPrice,
        },
      ]);
    }
    showToast(`Agregado ${part.sku} (${activeTier})`);
  };

  const changeQty = (partId: string, delta: number) => {
    onUpdateCart(
      cart
        .map((c) => (c.partId === partId ? {...c, cantidad: c.cantidad + delta} : c))
        .filter((c) => c.cantidad > 0),
    );
  };

  const handleSaveOrder = () => {
    if (!activeClient) {
      showToast('Selecciona un cliente.');
      return;
    }
    if (cart.length === 0) {
      showToast('Agrega al menos una refacción al pedido.');
      return;
    }
    const folio = `MD-${new Date().toISOString().slice(2, 4)}${new Date().toISOString().slice(5, 7)}-${String(
      orders.length + 1,
    ).padStart(3, '0')}`;
    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      folio,
      fecha: new Date().toISOString().slice(0, 10),
      clienteId: activeClient.id,
      clienteNombre: activeClient.nombre,
      listaPrecio: activeTier,
      items: cart,
      descuentoPct,
      aplicaIva,
      subtotal: totals.subtotal,
      descuento: totals.descuento,
      iva: totals.iva,
      total: totals.total,
      estatus: estatusInicial,
      notas: notas.trim(),
    };
    onCreateOrder(newOrder);
    onUpdateCart([]);
    setNotas('');
    setDescuentoPct(0);
    setSubTab('historial');
    showToast(`Pedido ${folio} guardado (${mxn(newOrder.total)})`);
  };

  const handleShareOrder = async (order: OrderRecord) => {
    const lines = [
      `PEDIDO / COTIZACIÓN ${order.folio}`,
      `Cliente: ${order.clienteNombre}`,
      `Fecha: ${order.fecha} · Lista: ${order.listaPrecio}`,
      ...order.items.map(
        (i) => `• ${i.cantidad}x ${i.sku} ${i.descripcion} (${mxn(i.cantidad * i.precioUnitario)})`,
      ),
      `Total: ${mxn(order.total)}`,
    ].join('\n');

    if (navigator.share) {
      try {
        await navigator.share({title: order.folio, text: lines});
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(lines);
      showToast('Resumen copiado al portapapeles');
    }
  };

  return (
    <div>
      <div className="seg-tabs no-print">
        <button
          type="button"
          className={`seg-tab ${subTab === 'nuevo' ? 'active' : ''}`}
          onClick={() => setSubTab('nuevo')}
        >
          Cotizador / Nuevo Pedido ({cart.length})
        </button>
        <button
          type="button"
          className={`seg-tab ${subTab === 'historial' ? 'active' : ''}`}
          onClick={() => setSubTab('historial')}
        >
          Historial de Pedidos ({orders.length})
        </button>
      </div>

      {subTab === 'nuevo' ? (
        <div className="split-2">
          {/* Left column: Client & Totals */}
          <div>
            <div className="card">
              <div className="sec-head">
                <h2 className="sec-title">Datos del Pedido</h2>
                <span className="badge b-info">{activeTier}</span>
              </div>

              <label className="field-lbl">Cliente</label>
              <select
                className="sel"
                style={{marginBottom: 8}}
                value={activeClient?.id || ''}
                onChange={(e) => {
                  onSelectClientId(e.target.value);
                  setTierOverride(null);
                }}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.codigo} · {c.nombre} ({c.ruta})
                  </option>
                ))}
              </select>

              {activeClient && (
                <div className="subcard" style={{fontSize: 12, marginBottom: 8}}>
                  <div>
                    <strong>Contacto:</strong> {activeClient.contacto} · {activeClient.telefono}
                  </div>
                  <div>
                    <strong>Crédito disp.:</strong>{' '}
                    {mxn(Math.max(0, activeClient.limiteCredito - activeClient.saldo))} (Saldo:{' '}
                    {mxn(activeClient.saldo)})
                  </div>
                </div>
              )}

              <div className="grid-2" style={{marginBottom: 8}}>
                <div>
                  <label className="field-lbl">Lista de Precio</label>
                  <select
                    className="sel"
                    value={activeTier}
                    onChange={(e) => setTierOverride(e.target.value as PriceTier)}
                  >
                    <option value="Mayorista">Mayorista</option>
                    <option value="MDVOR">MDVOR</option>
                    <option value="Taller">Taller</option>
                    <option value="Público">Público</option>
                  </select>
                </div>
                <div>
                  <label className="field-lbl">Descuento (%)</label>
                  <input
                    className="inp"
                    type="number"
                    min={0}
                    max={40}
                    value={descuentoPct}
                    onChange={(e) => setDescuentoPct(Number(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="grid-2" style={{marginBottom: 8}}>
                <div>
                  <label className="field-lbl">Estatus</label>
                  <select
                    className="sel"
                    value={estatusInicial}
                    onChange={(e) => setEstatusInicial(e.target.value as OrderStatus)}
                  >
                    <option value="Cotización">Cotización</option>
                    <option value="Confirmado">Confirmado</option>
                    <option value="Surtiendo">Surtiendo</option>
                  </select>
                </div>
                <div style={{display: 'flex', alignItems: 'flex-end', paddingBottom: 8}}>
                  <label style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700}}>
                    <input
                      type="checkbox"
                      checked={aplicaIva}
                      onChange={(e) => setAplicaIva(e.target.checked)}
                    />
                    Incluir IVA 16%
                  </label>
                </div>
              </div>

              <label className="field-lbl">Notas de entrega / Facturación</label>
              <textarea
                className="txa"
                style={{minHeight: 58, marginBottom: 10}}
                placeholder="Indicaciones de ruta, paquetería o condiciones..."
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
              />

              <div className="subcard">
                <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 13}}>
                  <span>Subtotal</span>
                  <strong>{mxn(totals.subtotal)}</strong>
                </div>
                {totals.descuento > 0 && (
                  <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--green-text)'}}>
                    <span>Descuento ({descuentoPct}%)</span>
                    <strong>-{mxn(totals.descuento)}</strong>
                  </div>
                )}
                {aplicaIva && (
                  <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 13}}>
                    <span>IVA (16%)</span>
                    <strong>{mxn(totals.iva)}</strong>
                  </div>
                )}
                <div className="divider" />
                <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 800}}>
                  <span>Total</span>
                  <span style={{color: 'var(--primary)'}}>{mxn(totals.total)}</span>
                </div>
              </div>

              <div className="grid-2">
                <button type="button" className="btn btn-pri" onClick={handleSaveOrder}>
                  💾 Guardar Pedido
                </button>
                <button type="button" className="btn btn-sec" onClick={() => window.print()}>
                  🖨️ Imprimir
                </button>
              </div>
            </div>
          </div>

          {/* Right column: Cart + Quick Add */}
          <div>
            <div className="card cyan">
              <div className="sec-head">
                <h3 className="sec-title">Partidas en Carrito ({cart.length})</h3>
                {cart.length > 0 && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => onUpdateCart([])}>
                    Vaciar
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="empty-box" style={{padding: 18}}>
                  Agrega refacciones desde el buscador de abajo o desde el Catálogo.
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.partId}
                    className="subcard"
                    style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}
                  >
                    <div style={{minWidth: 0, flex: 1}}>
                      <div className="mono" style={{fontSize: 11.5, fontWeight: 800, color: 'var(--primary)'}}>
                        {item.sku} · {item.marca}
                      </div>
                      <div style={{fontSize: 13, fontWeight: 700}}>{item.descripcion}</div>
                      <div style={{fontSize: 12, color: 'var(--muted)'}}>
                        {mxn(item.precioUnitario)} c/u →{' '}
                        <strong style={{color: 'var(--text)'}}>{mxn(item.cantidad * item.precioUnitario)}</strong>
                      </div>
                    </div>
                    <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                      <button
                        type="button"
                        className="btn btn-sec btn-sm"
                        style={{minWidth: 34}}
                        onClick={() => changeQty(item.partId, -1)}
                      >
                        −
                      </button>
                      <strong className="mono" style={{minWidth: 22, textAlign: 'center'}}>
                        {item.cantidad}
                      </strong>
                      <button
                        type="button"
                        className="btn btn-sec btn-sm"
                        style={{minWidth: 34}}
                        onClick={() => changeQty(item.partId, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="card no-print">
              <div className="sec-head">
                <h3 className="sec-title">Buscador Rápido de Refacciones</h3>
              </div>
              <input
                className="inp"
                type="search"
                placeholder="SKU, OEM o aplicación..."
                style={{marginBottom: 8}}
                value={partSearch}
                onChange={(e) => setPartSearch(e.target.value)}
              />
              {matchingParts.map((p) => (
                <div
                  key={p.id}
                  className="subcard"
                  style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}
                >
                  <div style={{minWidth: 0}}>
                    <div className="mono" style={{fontSize: 11.5, fontWeight: 700, color: 'var(--primary)'}}>
                      {p.sku} · Stock {p.stock}
                    </div>
                    <div style={{fontSize: 13, fontWeight: 600}}>{p.descripcion}</div>
                    <div style={{fontSize: 11.5, color: 'var(--muted)'}}>
                      {p.marca} · {mxn(getPriceForTier(p, activeTier))} ({activeTier})
                    </div>
                  </div>
                  <button type="button" className="btn btn-pri btn-sm" onClick={() => addPartToCart(p)}>
                    + Añadir
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div>
          {orders.length === 0 ? (
            <div className="empty-box">Aún no hay pedidos guardados.</div>
          ) : (
            orders.map((ord) => (
              <div key={ord.id} className="card">
                <div className="sec-head">
                  <div>
                    <span className="mono" style={{fontWeight: 800, fontSize: 14, color: 'var(--primary)'}}>
                      {ord.folio}
                    </span>
                    <span style={{fontSize: 12, color: 'var(--muted)', marginLeft: 8}}>{ord.fecha}</span>
                  </div>
                  <span
                    className={`badge ${
                      ord.estatus === 'Entregado'
                        ? 'b-ok'
                        : ord.estatus === 'Surtiendo'
                          ? 'b-warn'
                          : ord.estatus === 'Cotización'
                            ? 'b-purple'
                            : 'b-info'
                    }`}
                  >
                    {ord.estatus}
                  </span>
                </div>
                <div style={{fontWeight: 700, fontSize: 15, marginBottom: 4}}>{ord.clienteNombre}</div>
                <div style={{fontSize: 12.5, color: 'var(--muted)', marginBottom: 8}}>
                  {ord.items.length} partidas · Lista {ord.listaPrecio} · Total:{' '}
                  <strong style={{color: 'var(--text)', fontSize: 14}}>{mxn(ord.total)}</strong>
                </div>
                {ord.notas && (
                  <div className="subcard" style={{fontSize: 12}}>
                    {ord.notas}
                  </div>
                )}
                <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
                  <select
                    className="sel"
                    style={{width: 'auto', minHeight: 36, padding: '4px 10px', fontSize: 12}}
                    value={ord.estatus}
                    onChange={(e) => {
                      onUpdateOrderStatus(ord.id, e.target.value as OrderStatus);
                      showToast(`Pedido ${ord.folio} → ${e.target.value}`);
                    }}
                  >
                    <option value="Cotización">Cotización</option>
                    <option value="Confirmado">Confirmado</option>
                    <option value="Surtiendo">Surtiendo</option>
                    <option value="Entregado">Entregado</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-sec btn-sm"
                    onClick={() => {
                      exportOrderToExcel(ord);
                      showToast(`Pedido ${ord.folio} exportado a Excel`);
                    }}
                  >
                    📤 Excel
                  </button>
                  <button type="button" className="btn btn-sec btn-sm" onClick={() => handleShareOrder(ord)}>
                    📤 Compartir
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
