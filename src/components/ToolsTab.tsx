import React, {useRef, useState} from 'react';
import {ClientRecord, OrderRecord, PartRecord, ThemeMode, UserSession} from '../types/mdsuite';
import {getActivatedLicense, saveActivatedLicense, setMasterPin} from '../utils/auth';
import {exportCatalogToExcel, exportClientsToExcel, exportMdvReportToExcel} from '../utils/excel';
import {PWAInstallButton} from './PWAInstallButton';

interface ToolsTabProps {
  session: UserSession;
  theme: ThemeMode;
  clients: ClientRecord[];
  parts: PartRecord[];
  orders: OrderRecord[];
  onToggleTheme: () => void;
  onResetDemoData: () => void;
  onRestoreBackup: (data: {clients?: ClientRecord[]; parts?: PartRecord[]; orders?: OrderRecord[]}) => void;
  onLogout: () => void;
  showToast: (msg: string) => void;
}

export const ToolsTab: React.FC<ToolsTabProps> = ({
  session,
  theme,
  clients,
  parts,
  orders,
  onToggleTheme,
  onResetDemoData,
  onRestoreBackup,
  onLogout,
  showToast,
}) => {
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const backupInputRef = useRef<HTMLInputElement>(null);
  const license = getActivatedLicense();

  const handleChangePin = () => {
    if (!/^\d{4,8}$/.test(newPin)) {
      showToast('El PIN debe tener entre 4 y 8 dígitos.');
      return;
    }
    if (newPin !== confirmPin) {
      showToast('Los PIN no coinciden.');
      return;
    }
    if (session.role === 'Master') {
      setMasterPin(newPin);
      showToast('PIN Master actualizado correctamente.');
    } else if (license) {
      saveActivatedLicense({...license, pin: newPin});
      showToast('PIN de licencia actualizado correctamente.');
    } else {
      showToast('En Modo Demo no se guarda PIN.');
    }
    setNewPin('');
    setConfirmPin('');
  };

  const handleExportJson = () => {
    const payload = {
      version: 'MD SUITE MCL V5.0',
      exportedAt: new Date().toISOString(),
      clients,
      parts,
      orders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MD_Suite_Respaldo_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado');
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {clients?: ClientRecord[]; parts?: PartRecord[]; orders?: OrderRecord[]};
      onRestoreBackup(parsed);
      showToast('Respaldo JSON restaurado correctamente');
    } catch {
      showToast('Archivo JSON inválido.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="split-50">
      <div>
        <div className="card">
          <div className="sec-head">
            <h2 className="sec-title">Aplicación PWA · iOS Safari y Offline</h2>
            <span className="badge b-ok">Lista para Instalar</span>
          </div>
          <p style={{fontSize: 13, color: 'var(--muted)', margin: '0 0 10px 0'}}>
            MD SUITE MCL V5.0 almacena tus datos localmente en el dispositivo y funciona sin conexión mediante Service Worker.
          </p>
          <div style={{marginBottom: 10}}>
            <PWAInstallButton />
          </div>
          <button type="button" className="btn btn-sec" style={{width: '100%'}} onClick={onToggleTheme}>
            {theme === 'dark' ? '☀️ Cambiar a Tema Claro' : '🌙 Cambiar a Tema Oscuro'}
          </button>
        </div>

        <div className="card cyan">
          <div className="sec-head">
            <h3 className="sec-title">Exportaciones Excel y Respaldo</h3>
            <span className="badge b-info">SheetJS</span>
          </div>
          <div className="grid-2" style={{marginBottom: 8}}>
            <button
              type="button"
              className="btn btn-sec btn-sm"
              onClick={() => {
                exportClientsToExcel(clients);
                showToast('Clientes exportados (.xlsx)');
              }}
            >
              📤 Clientes .xlsx
            </button>
            <button
              type="button"
              className="btn btn-sec btn-sm"
              onClick={() => {
                exportCatalogToExcel(parts);
                showToast('Catálogo exportado (.xlsx)');
              }}
            >
              📤 Catálogo .xlsx
            </button>
          </div>
          <div className="grid-2" style={{marginBottom: 8}}>
            <button
              type="button"
              className="btn btn-sec btn-sm"
              onClick={() => {
                exportMdvReportToExcel(clients, orders);
                showToast('Reporte MDVOR exportado (.xlsx)');
              }}
            >
              📊 MDVOR .xlsx
            </button>
            <button type="button" className="btn btn-pri btn-sm" onClick={handleExportJson}>
              💾 Respaldo JSON
            </button>
          </div>
          <div className="grid-2">
            <button type="button" className="btn btn-sec btn-sm" onClick={() => backupInputRef.current?.click()}>
              📥 Restaurar JSON
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={onResetDemoData}>
              ↺ Restablecer Base
            </button>
          </div>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportJson}
          />
        </div>
      </div>

      <div>
        <div className="card purple">
          <div className="sec-head">
            <h3 className="sec-title">Seguridad y Sesión Local</h3>
            <span className="badge b-purple">{session.role}</span>
          </div>
          <div className="subcard" style={{fontSize: 13}}>
            <div><strong>Usuario activo:</strong> {session.username}</div>
            <div><strong>Nombre:</strong> {session.displayName}</div>
            {license && (
              <>
                <div><strong>Correo:</strong> {license.email}</div>
                <div><strong>Llave:</strong> <span className="mono">{license.key}</span></div>
              </>
            )}
          </div>

          {session.role !== 'Demo' && (
            <div className="subcard">
              <div style={{fontWeight: 700, fontSize: 13, marginBottom: 6}}>Cambiar PIN de Acceso</div>
              <div className="grid-2" style={{marginBottom: 8}}>
                <input
                  className="inp"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="Nuevo PIN"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                />
                <input
                  className="inp"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="Confirmar PIN"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-purple btn-sm" style={{width: '100%'}} onClick={handleChangePin}>
                Actualizar PIN
              </button>
            </div>
          )}

          <button type="button" className="btn btn-danger" style={{width: '100%'}} onClick={onLogout}>
            🔒 Cerrar Sesión
          </button>
        </div>
      </div>
    </div>
  );
};
