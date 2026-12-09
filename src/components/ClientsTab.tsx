import React, {useMemo, useRef, useState} from 'react';
import {ClientRecord, ClientStatus, PriceTier, VisitLog} from '../types/mdsuite';
import {exportClientsToExcel, parseExcelFile} from '../utils/excel';

interface ClientsTabProps {
  clients: ClientRecord[];
  visits: VisitLog[];
  onAddClient: (client: ClientRecord) => void;
  onImportClients: (clients: ClientRecord[]) => void;
  onRecordPayment: (clientId: string, amount: number, note: string) => void;
  onAddVisit: (visit: VisitLog) => void;
  onStartOrderForClient: (clientId: string) => void;
  showToast: (msg: string) => void;
}

const mxn = (n: number) =>
  n.toLocaleString('es-MX', {style: 'currency', currency: 'MXN', maximumFractionDigits: 0});

export const ClientsTab: React.FC<ClientsTabProps> = ({
  clients,
  visits,
  onAddClient,
  onImportClients,
  onRecordPayment,
  onAddVisit,
  onStartOrderForClient,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | ClientStatus>('Todos');
  const [routeFilter, setRouteFilter] = useState<string>('Todas');
  const [selectedId, setSelectedId] = useState<string>(clients[0]?.id || '');
  const [showNewModal, setShowNewModal] = useState(false);
  const [abonoAmount, setAbonoAmount] = useState('');
  const [visitNote, setVisitNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // New client form
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [ruta, setRuta] = useState('Tuxtla Centro');
  const [ciudad, setCiudad] = useState('Tuxtla Gutiérrez');
  const [estatus, setEstatus] = useState<ClientStatus>('Activo');
  const [listaPrecio, setListaPrecio] = useState<PriceTier>('Taller');
  const [limiteCredito, setLimiteCredito] = useState('25000');

  const routes = useMemo(() => {
    const set = new Set(clients.map((c) => c.ruta));
    return ['Todas', ...Array.from(set)];
  }, [clients]);

  const filtered = useMemo(() => {
    return clients.filter((c) => {
      if (statusFilter !== 'Todos' && c.estatus !== statusFilter) return false;
      if (routeFilter !== 'Todas' && c.ruta !== routeFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        c.nombre.toLowerCase().includes(q) ||
        c.codigo.toLowerCase().includes(q) ||
        c.contacto.toLowerCase().includes(q) ||
        c.ruta.toLowerCase().includes(q)
      );
    });
  }, [clients, statusFilter, routeFilter, search]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedId) || filtered[0] || clients[0],
    [clients, filtered, selectedId],
  );

  const clientVisits = useMemo(
    () => visits.filter((v) => v.clienteId === selectedClient?.id),
    [visits, selectedClient],
  );

  const handleSaveClient = () => {
    if (!nombre.trim()) {
      showToast('El nombre del negocio es obligatorio.');
      return;
    }
    const nextNum = clients.length + 1;
    const newClient: ClientRecord = {
      id: `cli-${Date.now()}`,
      codigo: `MD-C${String(nextNum).padStart(3, '0')}`,
      nombre: nombre.trim(),
      contacto: contacto.trim() || 'Por asignar',
      telefono: telefono.trim() || '9610000000',
      rfc: 'XAXX010101000',
      ruta,
      ciudad,
      estatus,
      listaPrecio,
      limiteCredito: Number(limiteCredito) || 20000,
      saldo: 0,
      compraMes: 0,
      metaMes: 20000,
      ultimaCompra: new Date().toISOString().slice(0, 10),
    };
    onAddClient(newClient);
    setSelectedId(newClient.id);
    setShowNewModal(false);
    setNombre('');
    setContacto('');
    setTelefono('');
    showToast(`Cliente ${newClient.codigo} agregado`);
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseExcelFile(file);
      if (rows.length === 0) {
        showToast('El archivo Excel no contiene filas.');
        return;
      }
      const parsed: ClientRecord[] = rows.map((r, i) => ({
        id: `imp-c-${Date.now()}-${i}`,
        codigo: String(r.Codigo ?? r.codigo ?? `MD-IMP-${i + 1}`),
        nombre: String(r.Nombre ?? r.nombre ?? r.Cliente ?? `Cliente ${i + 1}`),
        contacto: String(r.Contacto ?? r.contacto ?? 'Titular'),
        telefono: String(r.Telefono ?? r.telefono ?? '9610000000'),
        rfc: String(r.RFC ?? r.rfc ?? 'XAXX010101000'),
        ruta: String(r.Ruta ?? r.ruta ?? 'Tuxtla Centro'),
        ciudad: String(r.Ciudad ?? r.ciudad ?? 'Tuxtla Gutiérrez'),
        estatus: (['Activo', 'MDVOR', 'En Riesgo', 'Crédito'].includes(String(r.Estatus ?? ''))
          ? String(r.Estatus)
          : 'Activo') as ClientStatus,
        listaPrecio: (['Mayorista', 'Taller', 'Público', 'MDVOR'].includes(String(r.ListaPrecio ?? ''))
          ? String(r.ListaPrecio)
          : 'Taller') as PriceTier,
        limiteCredito: Number(r.LimiteCredito ?? r.limiteCredito ?? 25000) || 25000,
        saldo: Number(r.Saldo ?? r.saldo ?? 0) || 0,
        compraMes: Number(r.CompraMes ?? r.compraMes ?? 0) || 0,
        metaMes: Number(r.MetaMes ?? r.metaMes ?? 20000) || 20000,
        ultimaCompra: String(r.UltimaCompra ?? r.ultimaCompra ?? new Date().toISOString().slice(0, 10)),
      }));
      onImportClients(parsed);
      showToast(`${parsed.length} clientes importados desde Excel`);
    } catch {
      showToast('Error al leer archivo Excel de clientes.');
    } finally {
      e.target.value = '';
    }
  };

  const handleLogPaymentOrVisit = (tipo: 'Visita' | 'Cobranza') => {
    if (!selectedClient) return;
    const amt = Number(abonoAmount) || 0;
    if (tipo === 'Cobranza' && amt <= 0) {
      showToast('Ingresa un monto de abono válido.');
      return;
    }
    if (tipo === 'Cobranza') {
      onRecordPayment(selectedClient.id, amt, visitNote.trim() || `Abono registrado (${mxn(amt)})`);
      setAbonoAmount('');
      setVisitNote('');
      showToast(`Abono de ${mxn(amt)} aplicado a ${selectedClient.nombre}`);
      return;
    }
    onAddVisit({
      id: `vis-${Date.now()}`,
      fecha: new Date().toLocaleString('es-MX', {dateStyle: 'short', timeStyle: 'short'}),
      clienteId: selectedClient.id,
      clienteNombre: selectedClient.nombre,
      tipo: 'Visita',
      nota: visitNote.trim() || 'Visita de seguimiento comercial en ruta.',
    });
    setVisitNote('');
    showToast('Visita registrada en bitácora');
  };

  return (
    <div>
      <div className="card">
        <div className="sec-head">
          <h2 className="sec-title">Cartera de Clientes ({clients.length})</h2>
          <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
            <button type="button" className="btn btn-sec btn-sm" onClick={() => fileRef.current?.click()}>
              📥 Importar Excel
            </button>
            <button
              type="button"
              className="btn btn-sec btn-sm"
              onClick={() => {
                exportClientsToExcel(clients);
                showToast('Clientes exportados a Excel (.xlsx)');
              }}
            >
              📤 Exportar .xlsx
            </button>
            <button type="button" className="btn btn-pri btn-sm" onClick={() => setShowNewModal(true)}>
              + Nuevo Cliente
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleImportExcel}
          />
        </div>

        <div className="grid-2" style={{marginBottom: 8}}>
          <input
            className="inp"
            type="search"
            placeholder="Buscar cliente, código o contacto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="sel" value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)}>
            {routes.map((r) => (
              <option key={r} value={r}>
                Ruta: {r}
              </option>
            ))}
          </select>
        </div>

        <div className="chip-scroll">
          {(['Todos', 'MDVOR', 'Activo', 'Crédito', 'En Riesgo'] as const).map((st) => (
            <button
              key={st}
              type="button"
              className={`chip ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="split-2">
        {/* Client list */}
        <div style={{maxHeight: '62dvh', overflowY: 'auto', paddingRight: 2}}>
          {filtered.length === 0 ? (
            <div className="empty-box">No hay clientes con ese criterio.</div>
          ) : (
            filtered.map((c) => {
              const isSelected = selectedClient?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`card ${
                    c.estatus === 'MDVOR'
                      ? 'cyan'
                      : c.estatus === 'En Riesgo'
                        ? 'red'
                        : c.estatus === 'Crédito'
                          ? 'amber'
                          : 'green'
                  }`}
                  style={{
                    cursor: 'pointer',
                    outline: isSelected ? '2px solid var(--primary)' : 'none',
                  }}
                >
                  <div className="sec-head" style={{marginBottom: 4}}>
                    <span className="mono" style={{fontSize: 11.5, fontWeight: 800, color: 'var(--primary)'}}>
                      {c.codigo} · {c.ruta}
                    </span>
                    <span
                      className={`badge ${
                        c.estatus === 'MDVOR'
                          ? 'b-info'
                          : c.estatus === 'En Riesgo'
                            ? 'b-err'
                            : c.estatus === 'Crédito'
                              ? 'b-warn'
                              : 'b-ok'
                      }`}
                    >
                      {c.estatus}
                    </span>
                  </div>
                  <div style={{fontWeight: 700, fontSize: 14.5}}>{c.nombre}</div>
                  <div style={{fontSize: 12, color: 'var(--muted)', marginTop: 2}}>
                    {c.contacto} · Saldo: <strong>{mxn(c.saldo)}</strong>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Client detail */}
        <div>
          {selectedClient ? (
            <div className="card">
              <div className="sec-head">
                <div>
                  <div className="mono" style={{fontSize: 12, fontWeight: 800, color: 'var(--primary)'}}>
                    {selectedClient.codigo} · Lista {selectedClient.listaPrecio}
                  </div>
                  <h3 className="sec-title" style={{fontSize: 19}}>{selectedClient.nombre}</h3>
                </div>
                <button
                  type="button"
                  className="btn btn-pri btn-sm"
                  onClick={() => onStartOrderForClient(selectedClient.id)}
                >
                  + Cotizar / Pedido
                </button>
              </div>

              <div className="subcard" style={{fontSize: 13, lineHeight: 1.5}}>
                <div><strong>Contacto:</strong> {selectedClient.contacto} · <strong>Tel:</strong> {selectedClient.telefono}</div>
                <div><strong>Ruta / Ciudad:</strong> {selectedClient.ruta} · {selectedClient.ciudad}</div>
                <div><strong>RFC:</strong> <span className="mono">{selectedClient.rfc}</span> · <strong>Última compra:</strong> {selectedClient.ultimaCompra}</div>
              </div>

              <div className="kpi-row">
                <div className="kpi-box">
                  <div className="kpi-val">{mxn(selectedClient.compraMes)}</div>
                  <div className="kpi-lbl">Compra Mes</div>
                </div>
                <div className="kpi-box" style={{borderTopColor: 'var(--amber)'}}>
                  <div className="kpi-val">{mxn(selectedClient.saldo)}</div>
                  <div className="kpi-lbl">Saldo Actual</div>
                </div>
                <div className="kpi-box" style={{borderTopColor: 'var(--green)'}}>
                  <div className="kpi-val">{mxn(Math.max(0, selectedClient.limiteCredito - selectedClient.saldo))}</div>
                  <div className="kpi-lbl">Crédito Disp.</div>
                </div>
              </div>

              <div className="subcard">
                <div style={{fontWeight: 700, fontSize: 13, marginBottom: 6}}>Registrar Visita o Abono</div>
                <div className="grid-2" style={{marginBottom: 8}}>
                  <input
                    className="inp"
                    type="number"
                    placeholder="Abono ($ MXN)"
                    value={abonoAmount}
                    onChange={(e) => setAbonoAmount(e.target.value)}
                  />
                  <input
                    className="inp"
                    type="text"
                    placeholder="Nota de visita o pago..."
                    value={visitNote}
                    onChange={(e) => setVisitNote(e.target.value)}
                  />
                </div>
                <div className="grid-2">
                  <button type="button" className="btn btn-green btn-sm" onClick={() => handleLogPaymentOrVisit('Cobranza')}>
                    💵 Aplicar Abono
                  </button>
                  <button type="button" className="btn btn-sec btn-sm" onClick={() => handleLogPaymentOrVisit('Visita')}>
                    📍 Registrar Visita
                  </button>
                </div>
              </div>

              <div style={{fontWeight: 700, fontSize: 13, marginBottom: 6}}>Bitácora Reciente</div>
              {clientVisits.length === 0 ? (
                <div style={{fontSize: 12.5, color: 'var(--muted)'}}>Sin registros recientes para este cliente.</div>
              ) : (
                clientVisits.slice(0, 5).map((v) => (
                  <div key={v.id} className="subcard" style={{fontSize: 12}}>
                    <div style={{display: 'flex', justifyContent: 'space-between'}}>
                      <strong>{v.tipo}</strong>
                      <span style={{color: 'var(--muted)'}}>{v.fecha}</span>
                    </div>
                    <div>{v.nota}</div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="empty-box">Selecciona un cliente para ver su ficha.</div>
          )}
        </div>
      </div>

      {showNewModal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewModal(false);
          }}
        >
          <div className="modal-card">
            <div className="sec-head">
              <h3 className="sec-title">Nuevo Cliente</h3>
              <button type="button" className="btn btn-sec btn-sm" onClick={() => setShowNewModal(false)}>
                ✕
              </button>
            </div>

            <label className="field-lbl">Nombre comercial / Taller *</label>
            <input
              className="inp"
              style={{marginBottom: 8}}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Refaccionaria San José"
            />

            <div className="grid-2" style={{marginBottom: 8}}>
              <div>
                <label className="field-lbl">Contacto</label>
                <input className="inp" value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="Nombre" />
              </div>
              <div>
                <label className="field-lbl">Teléfono</label>
                <input className="inp" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="961..." />
              </div>
            </div>

            <div className="grid-2" style={{marginBottom: 8}}>
              <div>
                <label className="field-lbl">Ruta</label>
                <input className="inp" value={ruta} onChange={(e) => setRuta(e.target.value)} />
              </div>
              <div>
                <label className="field-lbl">Ciudad</label>
                <input className="inp" value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
              </div>
            </div>

            <div className="grid-2" style={{marginBottom: 12}}>
              <div>
                <label className="field-lbl">Estatus</label>
                <select className="sel" value={estatus} onChange={(e) => setEstatus(e.target.value as ClientStatus)}>
                  <option value="Activo">Activo</option>
                  <option value="MDVOR">MDVOR</option>
                  <option value="Crédito">Crédito</option>
                  <option value="En Riesgo">En Riesgo</option>
                </select>
              </div>
              <div>
                <label className="field-lbl">Lista de Precio</label>
                <select className="sel" value={listaPrecio} onChange={(e) => setListaPrecio(e.target.value as PriceTier)}>
                  <option value="Taller">Taller</option>
                  <option value="Mayorista">Mayorista</option>
                  <option value="MDVOR">MDVOR</option>
                  <option value="Público">Público</option>
                </select>
              </div>
            </div>

            <label className="field-lbl">Límite de Crédito ($ MXN)</label>
            <input
              className="inp"
              type="number"
              style={{marginBottom: 12}}
              value={limiteCredito}
              onChange={(e) => setLimiteCredito(e.target.value)}
            />

            <button type="button" className="btn btn-pri" style={{width: '100%'}} onClick={handleSaveClient}>
              Guardar Cliente
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
