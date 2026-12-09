import React, {useRef, useState} from 'react';
import {PartCategory, PartRecord} from '../types/mdsuite';
import {exportCatalogToExcel, parseExcelFile} from '../utils/excel';

interface CatalogTabProps {
  parts: PartRecord[];
  onAddToCart: (part: PartRecord) => void;
  onAddPart: (part: PartRecord) => void;
  onImportParts: (parts: PartRecord[]) => void;
  showToast: (msg: string) => void;
}

const CATEGORIES: Array<'Todas' | PartCategory | 'MDVOR' | 'StockBajo'> = [
  'Todas',
  'MDVOR',
  'StockBajo',
  'Frenos',
  'Suspensión',
  'Motor',
  'Eléctrico',
  'Filtros',
  'Transmisión',
];

const mxn = (n: number) =>
  n.toLocaleString('es-MX', {style: 'currency', currency: 'MXN', maximumFractionDigits: 2});

export const CatalogTab: React.FC<CatalogTabProps> = ({
  parts,
  onAddToCart,
  onAddPart,
  onImportParts,
  showToast,
}) => {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<(typeof CATEGORIES)[number]>('Todas');
  const [showNewModal, setShowNewModal] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // New part form
  const [sku, setSku] = useState('');
  const [oem, setOem] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [marca, setMarca] = useState('');
  const [categoria, setCategoria] = useState<PartCategory>('Frenos');
  const [aplicacion, setAplicacion] = useState('');
  const [stock, setStock] = useState('12');
  const [costo, setCosto] = useState('350');
  const [mdvor, setMdvor] = useState(false);

  const filtered = parts.filter((p) => {
    if (catFilter === 'MDVOR' && !p.mdvor) return false;
    if (catFilter === 'StockBajo' && p.stock > p.stockMin) return false;
    if (catFilter !== 'Todas' && catFilter !== 'MDVOR' && catFilter !== 'StockBajo' && p.categoria !== catFilter) {
      return false;
    }
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      p.sku.toLowerCase().includes(q) ||
      p.oem.toLowerCase().includes(q) ||
      p.descripcion.toLowerCase().includes(q) ||
      p.marca.toLowerCase().includes(q) ||
      p.aplicacion.toLowerCase().includes(q)
    );
  });

  const handleSavePart = () => {
    if (!sku.trim() || !descripcion.trim()) {
      showToast('SKU y descripción son obligatorios.');
      return;
    }
    const costNum = Math.max(1, Number(costo) || 100);
    const newPart: PartRecord = {
      id: `part-${Date.now()}`,
      sku: sku.trim().toUpperCase(),
      oem: oem.trim().toUpperCase() || 'N/A',
      descripcion: descripcion.trim(),
      marca: marca.trim() || 'Genérico MD',
      categoria,
      aplicacion: aplicacion.trim() || 'Universal',
      stock: Math.max(0, Number(stock) || 0),
      stockMin: 5,
      costo: costNum,
      precioMayorista: Math.round(costNum * 1.28),
      precioTaller: Math.round(costNum * 1.42),
      precioPublico: Math.round(costNum * 1.65),
      mdvor,
    };
    onAddPart(newPart);
    setShowNewModal(false);
    setSku('');
    setOem('');
    setDescripcion('');
    setMarca('');
    setAplicacion('');
    showToast(`Refacción ${newPart.sku} agregada al catálogo`);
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
      const parsed: PartRecord[] = rows.map((r, i) => {
        const c = Number(r.Costo ?? r.costo ?? 250) || 250;
        const rawCat = String(r.Categoria ?? r.categoria ?? 'Motor') as PartCategory;
        const validCats: PartCategory[] = ['Frenos', 'Suspensión', 'Motor', 'Eléctrico', 'Filtros', 'Transmisión'];
        return {
          id: `imp-p-${Date.now()}-${i}`,
          sku: String(r.SKU ?? r.sku ?? r.Codigo ?? `MD-IMP-${i + 1}`).toUpperCase(),
          oem: String(r.OEM ?? r.oem ?? 'N/A').toUpperCase(),
          descripcion: String(r.Descripcion ?? r.descripcion ?? r.Nombre ?? 'Refacción importada'),
          marca: String(r.Marca ?? r.marca ?? 'MD'),
          categoria: validCats.includes(rawCat) ? rawCat : 'Motor',
          aplicacion: String(r.Aplicacion ?? r.aplicacion ?? 'Multimarca'),
          stock: Number(r.Stock ?? r.stock ?? 10) || 0,
          stockMin: Number(r.StockMinimo ?? r.stockMin ?? 5) || 5,
          costo: c,
          precioMayorista: Number(r.PrecioMayorista ?? r.precioMayorista) || Math.round(c * 1.28),
          precioTaller: Number(r.PrecioTaller ?? r.precioTaller) || Math.round(c * 1.42),
          precioPublico: Number(r.PrecioPublico ?? r.precioPublico) || Math.round(c * 1.65),
          mdvor: String(r.MDVOR ?? r.mdvor ?? '').toUpperCase() === 'SI',
        };
      });
      onImportParts(parsed);
      showToast(`${parsed.length} refacciones importadas desde Excel`);
    } catch {
      showToast('No se pudo leer el archivo Excel.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div>
      <div className="card">
        <div className="sec-head">
          <h2 className="sec-title">Catálogo de Refacciones MD</h2>
          <div style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
            <button type="button" className="btn btn-sec btn-sm" onClick={() => fileRef.current?.click()}>
              📥 Importar Excel
            </button>
            <button
              type="button"
              className="btn btn-sec btn-sm"
              onClick={() => {
                exportCatalogToExcel(parts);
                showToast('Catálogo exportado a Excel (.xlsx)');
              }}
            >
              📤 Exportar .xlsx
            </button>
            <button type="button" className="btn btn-pri btn-sm" onClick={() => setShowNewModal(true)}>
              + Nueva Pieza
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

        <input
          className="inp"
          type="search"
          placeholder="Buscar por SKU, OEM, marca, aplicación o vehículo..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{marginBottom: 8}}
        />

        <div className="chip-scroll">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${catFilter === cat ? 'active' : ''}`}
              onClick={() => setCatFilter(cat)}
            >
              {cat === 'StockBajo' ? 'Stock Bajo' : cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-box">No se encontraron refacciones con ese filtro.</div>
      ) : (
        <div className="split-50">
          {filtered.map((p) => {
            const low = p.stock <= p.stockMin;
            return (
              <div key={p.id} className={`card ${low ? 'amber' : p.mdvor ? 'cyan' : ''}`} style={{marginBottom: 0}}>
                <div className="sec-head" style={{marginBottom: 4}}>
                  <div>
                    <span className="mono" style={{fontWeight: 800, fontSize: 13, color: 'var(--primary)'}}>
                      {p.sku}
                    </span>
                    <span className="mono" style={{fontSize: 11, color: 'var(--muted)', marginLeft: 8}}>
                      OEM: {p.oem}
                    </span>
                  </div>
                  <div style={{display: 'flex', gap: 4}}>
                    {p.mdvor && <span className="badge b-info">MDVOR</span>}
                    <span className={`badge ${low ? 'b-err' : 'b-ok'}`}>Stock: {p.stock}</span>
                  </div>
                </div>

                <div style={{fontWeight: 700, fontSize: 14.5, marginBottom: 2}}>{p.descripcion}</div>
                <div style={{fontSize: 12, color: 'var(--muted)', marginBottom: 8}}>
                  <strong>{p.marca}</strong> · {p.categoria} · {p.aplicacion}
                </div>

                <div className="grid-2" style={{gap: 6, marginBottom: 8}}>
                  <div className="subcard" style={{margin: 0, padding: '6px 8px'}}>
                    <div style={{fontSize: 10.5, color: 'var(--muted)', fontWeight: 700}}>MAYORISTA / MDVOR</div>
                    <div style={{fontWeight: 800, fontSize: 14, color: 'var(--primary)'}}>{mxn(p.precioMayorista)}</div>
                  </div>
                  <div className="subcard" style={{margin: 0, padding: '6px 8px'}}>
                    <div style={{fontSize: 10.5, color: 'var(--muted)', fontWeight: 700}}>TALLER / PÚBLICO</div>
                    <div style={{fontWeight: 700, fontSize: 13}}>
                      {mxn(p.precioTaller)} / {mxn(p.precioPublico)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-pri btn-sm"
                  style={{width: '100%'}}
                  onClick={() => onAddToCart(p)}
                >
                  + Agregar al Pedido
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showNewModal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewModal(false);
          }}
        >
          <div className="modal-card">
            <div className="sec-head">
              <h3 className="sec-title">Alta de Refacción</h3>
              <button type="button" className="btn btn-sec btn-sm" onClick={() => setShowNewModal(false)}>
                ✕
              </button>
            </div>

            <div className="grid-2" style={{marginBottom: 8}}>
              <div>
                <label className="field-lbl">SKU *</label>
                <input className="inp mono" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="MD-FR-9901" />
              </div>
              <div>
                <label className="field-lbl">No. OEM</label>
                <input className="inp mono" value={oem} onChange={(e) => setOem(e.target.value)} placeholder="41060-1FC0A" />
              </div>
            </div>

            <label className="field-lbl">Descripción *</label>
            <input
              className="inp"
              style={{marginBottom: 8}}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej. Juego de Balatas Cerámicas"
            />

            <div className="grid-2" style={{marginBottom: 8}}>
              <div>
                <label className="field-lbl">Marca</label>
                <input className="inp" value={marca} onChange={(e) => setMarca(e.target.value)} placeholder="Brembo / Monroe" />
              </div>
              <div>
                <label className="field-lbl">Categoría</label>
                <select
                  className="sel"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value as PartCategory)}
                >
                  <option value="Frenos">Frenos</option>
                  <option value="Suspensión">Suspensión</option>
                  <option value="Motor">Motor</option>
                  <option value="Eléctrico">Eléctrico</option>
                  <option value="Filtros">Filtros</option>
                  <option value="Transmisión">Transmisión</option>
                </select>
              </div>
            </div>

            <label className="field-lbl">Aplicación Vehicular</label>
            <input
              className="inp"
              style={{marginBottom: 8}}
              value={aplicacion}
              onChange={(e) => setAplicacion(e.target.value)}
              placeholder="Nissan Versa / March 12-23"
            />

            <div className="grid-2" style={{marginBottom: 10}}>
              <div>
                <label className="field-lbl">Stock Inicial</label>
                <input className="inp" type="number" value={stock} onChange={(e) => setStock(e.target.value)} />
              </div>
              <div>
                <label className="field-lbl">Costo Unitario ($)</label>
                <input className="inp" type="number" value={costo} onChange={(e) => setCosto(e.target.value)} />
              </div>
            </div>

            <label style={{display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, marginBottom: 12}}>
              <input type="checkbox" checked={mdvor} onChange={(e) => setMdvor(e.target.checked)} />
              Incluir en programa MDVOR
            </label>

            <button type="button" className="btn btn-pri" style={{width: '100%'}} onClick={handleSavePart}>
              Guardar Refacción
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
