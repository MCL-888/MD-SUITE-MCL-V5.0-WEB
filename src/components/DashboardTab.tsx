import React from 'react';
import {ClientRecord, OrderRecord, PartRecord, TabId, UserSession} from '../types/mdsuite';

interface DashboardTabProps {
  session: UserSession;
  clients: ClientRecord[];
  parts: PartRecord[];
  orders: OrderRecord[];
  onNavigate: (tab: TabId) => void;
  onSelectClientForOrder: (clientId: string) => void;
}

const mxn = (n: number) =>
  n.toLocaleString('es-MX', {style: 'currency', currency: 'MXN', maximumFractionDigits: 0});

export const DashboardTab: React.FC<DashboardTabProps> = ({
  session,
  clients,
  parts,
  orders,
  onNavigate,
  onSelectClientForOrder,
}) => {
  const totalVentasMes = clients.reduce((acc, c) => acc + c.compraMes, 0);
  const totalMetaMes = clients.reduce((acc, c) => acc + c.metaMes, 0);
  const pctMeta = totalMetaMes > 0 ? Math.min(100, Math.round((totalVentasMes / totalMetaMes) * 100)) : 0;

  const totalCartera = clients.reduce((acc, c) => acc + c.saldo, 0);
  const clientesMdv = clients.filter((c) => c.estatus === 'MDVOR');
  const clientesRiesgo = clients.filter((c) => c.estatus === 'En Riesgo');
  const stockCritico = parts.filter((p) => p.stock <= p.stockMin);
  const pedidosPendientes = orders.filter((o) => o.estatus !== 'Entregado');

  return (
    <div>
      <div className="legend-banner">
        <div>
          <strong>Bienvenido, {session.displayName}</strong> · Almacenamiento local cifrado en navegador (100% Offline)
        </div>
        <span className={`badge ${session.role === 'Demo' ? 'b-warn' : 'b-ok'}`}>
          {session.role === 'Demo' ? 'Sesión Demo 2h' : `Licencia ${session.role}`}
        </span>
      </div>

      <div className="kpi-row">
        <div className="kpi-box">
          <div className="kpi-val">{mxn(totalVentasMes)}</div>
          <div className="kpi-lbl">Venta Mes ({pctMeta}%)</div>
        </div>
        <div className="kpi-box" style={{borderTopColor: 'var(--cyan)'}}>
          <div className="kpi-val">{clients.length}</div>
          <div className="kpi-lbl">Clientes ({clientesMdv.length} MDVOR)</div>
        </div>
        <div className="kpi-box" style={{borderTopColor: 'var(--amber)'}}>
          <div className="kpi-val">{mxn(totalCartera)}</div>
          <div className="kpi-lbl">Saldo en Cartera</div>
        </div>
      </div>

      <div className="split-50">
        <div>
          <div className="card">
            <div className="sec-head">
              <h3 className="sec-title">Avance Meta Comercial</h3>
              <span className="badge b-info">{pctMeta}% completado</span>
            </div>
            <div style={{fontSize: 13, color: 'var(--muted)', marginBottom: 8}}>
              Acumulado: <strong>{mxn(totalVentasMes)}</strong> de <strong>{mxn(totalMetaMes)}</strong>
            </div>
            <div className="progress-track" style={{marginBottom: 10}}>
              <div
                className="progress-fill"
                style={{
                  width: `${pctMeta}%`,
                  background: pctMeta >= 80 ? 'var(--green)' : 'var(--primary)',
                }}
              />
            </div>
            <div className="grid-2">
              <button type="button" className="btn btn-pri btn-sm" onClick={() => onNavigate('pedidos')}>
                + Nuevo Pedido
              </button>
              <button type="button" className="btn btn-sec btn-sm" onClick={() => onNavigate('catalogo')}>
                Ver Catálogo ({parts.length})
              </button>
            </div>
          </div>

          <div className="card amber">
            <div className="sec-head">
              <h3 className="sec-title">Stock Crítico en Almacén</h3>
              <span className="badge b-warn">{stockCritico.length} SKU</span>
            </div>
            {stockCritico.length === 0 ? (
              <div style={{fontSize: 13, color: 'var(--muted)'}}>Todo el inventario se encuentra sobre mínimo.</div>
            ) : (
              stockCritico.slice(0, 5).map((p) => (
                <div key={p.id} className="subcard" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                  <div style={{minWidth: 0}}>
                    <div className="mono" style={{fontSize: 11.5, fontWeight: 700, color: 'var(--primary)'}}>{p.sku}</div>
                    <div style={{fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
                      {p.descripcion}
                    </div>
                  </div>
                  <span className="badge b-err">{p.stock} / mín {p.stockMin}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="card cyan">
            <div className="sec-head">
              <h3 className="sec-title">Pedidos Activos</h3>
              <span className="badge b-info">{pedidosPendientes.length} en curso</span>
            </div>
            {pedidosPendientes.length === 0 ? (
              <div style={{fontSize: 13, color: 'var(--muted)'}}>Sin pedidos pendientes por surtir.</div>
            ) : (
              pedidosPendientes.slice(0, 4).map((o) => (
                <div key={o.id} className="subcard" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                  <div style={{minWidth: 0}}>
                    <div className="mono" style={{fontSize: 12, fontWeight: 700}}>{o.folio} · {o.fecha}</div>
                    <div style={{fontSize: 13, fontWeight: 600}}>{o.clienteNombre}</div>
                  </div>
                  <div style={{textAlign: 'right'}}>
                    <div style={{fontWeight: 800, fontSize: 13.5}}>{mxn(o.total)}</div>
                    <span className={`badge ${o.estatus === 'Surtiendo' ? 'b-warn' : 'b-info'}`}>{o.estatus}</span>
                  </div>
                </div>
              ))
            )}
            <button type="button" className="btn btn-sec btn-sm" style={{width: '100%'}} onClick={() => onNavigate('pedidos')}>
              Ir a Pedidos y Cotizador
            </button>
          </div>

          <div className="card red">
            <div className="sec-head">
              <h3 className="sec-title">Clientes Prioritarios / En Riesgo</h3>
              <span className="badge b-err">{clientesRiesgo.length} cuentas</span>
            </div>
            {clientesRiesgo.slice(0, 4).map((c) => (
              <div key={c.id} className="subcard" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8}}>
                <div style={{minWidth: 0}}>
                  <div style={{fontSize: 13, fontWeight: 700}}>{c.nombre}</div>
                  <div style={{fontSize: 11.5, color: 'var(--muted)'}}>
                    {c.ruta} · Saldo {mxn(c.saldo)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-pri btn-sm"
                  onClick={() => onSelectClientForOrder(c.id)}
                >
                  Cotizar
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
