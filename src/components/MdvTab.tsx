import React, {useMemo, useState} from 'react';
import {ClientRecord, OrderRecord} from '../types/mdsuite';
import {exportMdvReportToExcel} from '../utils/excel';

interface MdvTabProps {
  clients: ClientRecord[];
  orders: OrderRecord[];
  showToast: (msg: string) => void;
}

const mxn = (n: number) =>
  n.toLocaleString('es-MX', {style: 'currency', currency: 'MXN', maximumFractionDigits: 0});

export const MdvTab: React.FC<MdvTabProps> = ({clients, orders, showToast}) => {
  const [onlyMdv, setOnlyMdv] = useState(true);

  const mdvClients = useMemo(
    () => (onlyMdv ? clients.filter((c) => c.estatus === 'MDVOR') : clients),
    [clients, onlyMdv],
  );

  const routeSummary = useMemo(() => {
    const map = new Map<string, {ruta: string; clientes: number; compra: number; meta: number; saldo: number}>();
    clients.forEach((c) => {
      const cur = map.get(c.ruta) || {ruta: c.ruta, clientes: 0, compra: 0, meta: 0, saldo: 0};
      cur.clientes += 1;
      cur.compra += c.compraMes;
      cur.meta += c.metaMes;
      cur.saldo += c.saldo;
      map.set(c.ruta, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.compra - a.compra);
  }, [clients]);

  const totalMdvSales = clients
    .filter((c) => c.estatus === 'MDVOR')
    .reduce((acc, c) => acc + c.compraMes, 0);
  const totalAllSales = clients.reduce((acc, c) => acc + c.compraMes, 0);
  const mdvShare = totalAllSales > 0 ? Math.round((totalMdvSales / totalAllSales) * 100) : 0;

  return (
    <div>
      <div className="kpi-row">
        <div className="kpi-box" style={{borderTopColor: 'var(--mdvor)'}}>
          <div className="kpi-val">{clients.filter((c) => c.estatus === 'MDVOR').length}</div>
          <div className="kpi-lbl">Cuentas MDVOR</div>
        </div>
        <div className="kpi-box">
          <div className="kpi-val">{mxn(totalMdvSales)}</div>
          <div className="kpi-lbl">Venta MDVOR ({mdvShare}%)</div>
        </div>
        <div className="kpi-box" style={{borderTopColor: 'var(--purple)'}}>
          <div className="kpi-val">{orders.length}</div>
          <div className="kpi-lbl">Pedidos Registrados</div>
        </div>
      </div>

      <div className="card cyan">
        <div className="sec-head">
          <h2 className="sec-title">Rendimiento por Ruta Comercial</h2>
          <button
            type="button"
            className="btn btn-pri btn-sm"
            onClick={() => {
              exportMdvReportToExcel(clients, orders);
              showToast('Reporte MDVOR exportado a Excel (.xlsx)');
            }}
          >
            📤 Exportar Reporte .xlsx
          </button>
        </div>

        <div className="tbl-wrap">
          <table className="md-table">
            <thead>
              <tr>
                <th>Ruta</th>
                <th className="num">Clientes</th>
                <th className="num">Venta Mes</th>
                <th className="num">Meta Mes</th>
                <th className="num">%</th>
                <th className="num">Saldo Cartera</th>
              </tr>
            </thead>
            <tbody>
              {routeSummary.map((r) => {
                const pct = r.meta > 0 ? Math.round((r.compra / r.meta) * 100) : 0;
                return (
                  <tr key={r.ruta}>
                    <td><strong>{r.ruta}</strong></td>
                    <td className="num">{r.clientes}</td>
                    <td className="num">{mxn(r.compra)}</td>
                    <td className="num">{mxn(r.meta)}</td>
                    <td className="num">
                      <span className={`badge ${pct >= 80 ? 'b-ok' : pct >= 55 ? 'b-warn' : 'b-err'}`}>
                        {pct}%
                      </span>
                    </td>
                    <td className="num">{mxn(r.saldo)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="sec-head">
          <h3 className="sec-title">Cumplimiento de Metas ({mdvClients.length})</h3>
          <div className="seg-tabs" style={{margin: 0, width: 'auto'}}>
            <button
              type="button"
              className={`seg-tab ${onlyMdv ? 'active' : ''}`}
              style={{minHeight: 32, padding: '4px 10px', fontSize: 12}}
              onClick={() => setOnlyMdv(true)}
            >
              Solo MDVOR
            </button>
            <button
              type="button"
              className={`seg-tab ${!onlyMdv ? 'active' : ''}`}
              style={{minHeight: 32, padding: '4px 10px', fontSize: 12}}
              onClick={() => setOnlyMdv(false)}
            >
              Todos ({clients.length})
            </button>
          </div>
        </div>

        <div className="tbl-wrap">
          <table className="md-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Ruta</th>
                <th>Estatus</th>
                <th className="num">Compra</th>
                <th className="num">Meta</th>
                <th className="num">Cumpl.</th>
              </tr>
            </thead>
            <tbody>
              {mdvClients.map((c) => {
                const pct = c.metaMes > 0 ? Math.round((c.compraMes / c.metaMes) * 100) : 0;
                return (
                  <tr key={c.id}>
                    <td className="mono">{c.codigo}</td>
                    <td><strong>{c.nombre}</strong></td>
                    <td>{c.ruta}</td>
                    <td>
                      <span className={`badge ${c.estatus === 'MDVOR' ? 'b-info' : c.estatus === 'En Riesgo' ? 'b-err' : 'b-ok'}`}>
                        {c.estatus}
                      </span>
                    </td>
                    <td className="num">{mxn(c.compraMes)}</td>
                    <td className="num">{mxn(c.metaMes)}</td>
                    <td className="num"><strong>{pct}%</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
