import React, {useState} from 'react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={compact ? 'btn btn-pri btn-sm' : 'btn btn-pri'}
        style={compact ? {minHeight: 34, fontSize: 11.5} : {width: '100%'}}
      >
        📲 Instalar App PWA
      </button>
    );
  }

  // Always offer iOS / manual install guide when on iOS or when requested in non-compact mode
  if (isIOS || !compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={compact ? 'btn btn-sec btn-sm' : 'btn btn-sec'}
          style={
            compact
              ? {
                  minHeight: 34,
                  fontSize: 11.5,
                  background: 'rgba(255,255,255,.12)',
                  borderColor: 'rgba(255,255,255,.25)',
                  color: '#fff',
                }
              : {width: '100%'}
          }
        >
          📲 Instalar en iOS / Pantalla de Inicio
        </button>

        {showIOSGuide && (
          <div
            className="modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="modal-card">
              <div className="sec-head">
                <h3 className="sec-title">Instalar MD Suite en iPhone / iPad (iOS Safari)</h3>
                <span className="badge b-info">PWA Offline</span>
              </div>
              <p style={{fontSize: 13, color: 'var(--muted)', margin: '0 0 10px 0'}}>
                Para usar <strong>MD SUITE MCL V5.0</strong> como aplicación nativa en pantalla completa y sin conexión:
              </p>
              <div className="subcard" style={{fontSize: 13, lineHeight: 1.55}}>
                <div>
                  <strong>1.</strong> Abre esta página en <strong>Safari</strong> (iPhone o iPad).
                </div>
                <div>
                  <strong>2.</strong> Toca el botón <strong>Compartir</strong> (cuadro con flecha hacia arriba) en la barra de Safari.
                </div>
                <div>
                  <strong>3.</strong> Desliza hacia abajo y toca <strong>Agregar a inicio</strong> (<em>Add to Home Screen</em>).
                </div>
                <div>
                  <strong>4.</strong> Confirma el nombre <strong>MD Suite</strong> y toca <strong>Agregar</strong>.
                </div>
              </div>
              <p style={{fontSize: 12, color: 'var(--muted)', margin: '8px 0 12px 0'}}>
                En Android Chrome / Desktop Edge: abre el menú del navegador (⋮) y selecciona{' '}
                <strong>Instalar aplicación</strong>.
              </p>
              <button
                type="button"
                className="btn btn-pri"
                style={{width: '100%'}}
                onClick={() => setShowIOSGuide(false)}
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 'calc(env(safe-area-inset-bottom) + 64px)',
        left: 12,
        zIndex: 110,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 12px',
        borderRadius: 999,
        background: 'var(--amber)',
        color: '#fff',
        fontSize: 12,
        fontWeight: 700,
        boxShadow: '0 6px 18px rgba(0,0,0,.25)',
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: '#fff',
        }}
      />
      Modo Offline · Operando con datos locales
    </div>
  );
};
