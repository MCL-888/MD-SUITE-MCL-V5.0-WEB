import React, {useState} from 'react';
import {UserSession} from '../types/mdsuite';
import {
  authenticateUser,
  buildActivationRequestText,
  createDemoSession,
  getActivatedLicense,
  saveActivatedLicense,
  saveSession,
  validateActivationKey,
} from '../utils/auth';
import {PWAInstallButton} from './PWAInstallButton';

interface LoginGateProps {
  onSuccess: (session: UserSession) => void;
  onToggleTheme: () => void;
  showToast: (msg: string) => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({
  onSuccess,
  onToggleTheme,
  showToast,
}) => {
  const existingLicense = getActivatedLicense();
  const [showActivate, setShowActivate] = useState(false);

  // Sign in state
  const [loginUser, setLoginUser] = useState(existingLicense?.username || 'AMACAL');
  const [loginPin, setLoginPin] = useState('');
  const [pinVisible, setPinVisible] = useState(false);

  // Activation state
  const [actFullName, setActFullName] = useState('');
  const [actEmail, setActEmail] = useState('');
  const [actUsername, setActUsername] = useState('');
  const [actKey, setActKey] = useState('');
  const [actPin1, setActPin1] = useState('');
  const [actPin2, setActPin2] = useState('');

  const handleSignIn = () => {
    const res = authenticateUser(loginUser, loginPin);
    if (res.ok) {
      showToast(`Bienvenido, ${res.session.displayName}`);
      onSuccess(res.session);
    } else {
      showToast(res.message);
    }
  };

  const handleStartDemo = () => {
    const session = createDemoSession();
    showToast('Modo Demo activado por 2 horas');
    onSuccess(session);
  };

  const handleShareRequest = async () => {
    if (!actFullName.trim() || !actEmail.trim() || !actUsername.trim()) {
      showToast('Completa Nombre, Correo y Usuario antes de solicitar.');
      return;
    }
    const text = buildActivationRequestText(actFullName, actEmail, actUsername);
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Solicitud Llave MD SUITE MCL V5.0',
          text,
        });
        showToast('Solicitud compartida');
        return;
      } catch {
        // Fallback to WhatsApp link
      }
    }
    const waUrl = `https://wa.me/529616996331?text=${encodeURIComponent(text)}`;
    window.location.href = waUrl;
  };

  const handleEmailRequest = () => {
    if (!actFullName.trim() || !actEmail.trim() || !actUsername.trim()) {
      showToast('Completa Nombre, Correo y Usuario antes de enviar.');
      return;
    }
    const text = buildActivationRequestText(actFullName, actEmail, actUsername);
    const subject = encodeURIComponent('Solicitud de Llave · MD SUITE MCL V5.0');
    const body = encodeURIComponent(text);
    window.location.href = `mailto:alberto.macalb@gmail.com?subject=${subject}&body=${body}`;
  };

  const handleCompleteActivation = () => {
    const fullName = actFullName.trim();
    const email = actEmail.trim();
    const username = actUsername.trim().toUpperCase();
    const key = actKey.trim().toUpperCase();

    if (!fullName || !email || !username) {
      showToast('Completa tu Nombre completo, Correo y Usuario.');
      return;
    }
    if (!validateActivationKey(key)) {
      showToast('Formato de llave inválido (Ej. MD-XXXX-XXXX).');
      return;
    }
    if (!/^\d{4,8}$/.test(actPin1)) {
      showToast('El PIN debe tener entre 4 y 8 dígitos numéricos.');
      return;
    }
    if (actPin1 !== actPin2) {
      showToast('Los PIN no coinciden.');
      return;
    }

    const lic = {
      fullName,
      email,
      username,
      key,
      pin: actPin1,
      activatedAt: new Date().toISOString(),
    };
    saveActivatedLicense(lic);

    const session: UserSession = {
      username,
      displayName: fullName,
      role: 'Activado',
      loggedInAt: Date.now(),
    };
    saveSession(session);
    showToast('Aplicación activada y PIN guardado localmente');
    onSuccess(session);
  };

  return (
    <div id="loginGate" className="login-wrap">
      <div className="login-col">
        <div className="hero-navy">
          <div className="md-badge hero-logo">MD</div>
          <div style={{flex: 1}}>
            <div className="head-font" style={{fontSize: 22, fontWeight: 800, letterSpacing: '.5px'}}>
              MD SUITE MCL V5.0
            </div>
            <div style={{fontSize: 12.5, color: '#93C5FD', fontWeight: 500}}>
              Refacciones MD · Acceso y Activación Local
            </div>
          </div>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onToggleTheme}
            title="Cambiar tema"
          >
            🌓
          </button>
        </div>

        <div style={{marginBottom: 12}}>
          <PWAInstallButton />
        </div>

        {/* Sign In Card */}
        {!showActivate ? (
          <div id="loginSignInCard" className="card">
            <div className="sec-head">
              <h2 className="sec-title">Iniciar Sesión</h2>
              <span id="loginStatusBadge" className="badge b-ok">
                {existingLicense ? `Activado: ${existingLicense.username}` : 'Master / Demo'}
              </span>
            </div>
            <p id="loginSubtitle" style={{fontSize: 12.5, color: 'var(--muted)', margin: '0 0 12px 0'}}>
              {existingLicense
                ? `Dispositivo activado para ${existingLicense.fullName}. Ingresa tu PIN o inicia como Master (AMACAL · PIN 2026).`
                : 'Acceso local seguro 100% offline. Usuario Master: AMACAL (PIN inicial: 2026) o prueba el Modo Demo (2h).'}
            </p>

            <label className="field-lbl">Usuario (Ej. AMACAL o MDUS-001)</label>
            <input
              id="loginUser"
              className="inp"
              type="text"
              placeholder="AMACAL o MDUS-001"
              style={{marginBottom: 10}}
              value={loginUser}
              onChange={(e) => setLoginUser(e.target.value)}
            />

            <label className="field-lbl">PIN (4 a 8 dígitos)</label>
            <div className="row-gap" style={{marginBottom: 14}}>
              <input
                id="loginPin"
                className="inp"
                type={pinVisible ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={8}
                placeholder="••••"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSignIn();
                }}
              />
              <button
                className="btn btn-sec btn-sm"
                style={{flex: '0 0 auto', minHeight: 42}}
                type="button"
                onClick={() => setPinVisible((v) => !v)}
              >
                {pinVisible ? '🙈' : '👁️'}
              </button>
            </div>

            <button
              type="button"
              className="btn btn-pri"
              style={{width: '100%', marginBottom: 8}}
              onClick={handleSignIn}
            >
              Entrar a MD SUITE MCL V5.0
            </button>
            <div className="grid-2">
              <button type="button" className="btn btn-sec" onClick={handleStartDemo}>
                ▶ Modo Demo (2h)
              </button>
              <button type="button" className="btn btn-sec" onClick={() => setShowActivate(true)}>
                🔑 Activar Llave
              </button>
            </div>
          </div>
        ) : (
          /* Initial Activation Card */
          <div id="loginActivateCard" className="card cyan">
            <div className="sec-head">
              <h2 className="sec-title">1. Registro y Activación Inicial</h2>
              <span className="badge b-info">1.ª vez</span>
            </div>
            <p style={{fontSize: 12.5, color: 'var(--muted)', margin: '0 0 10px 0'}}>
              Completa tu Nombre completo, Correo electrónico y Usuario. Solicita tu llave al 9616996331 o correo
              alberto.macalb@gmail.com y luego ingrésala aquí junto con tu PIN.
            </p>

            <label className="field-lbl">Nombre completo</label>
            <input
              id="actFullName"
              className="inp"
              type="text"
              placeholder="Ej. Juan Pérez López"
              style={{marginBottom: 8}}
              value={actFullName}
              onChange={(e) => setActFullName(e.target.value)}
            />

            <label className="field-lbl">Correo electrónico</label>
            <input
              id="actEmail"
              className="inp"
              type="email"
              placeholder="correo@ejemplo.com"
              style={{marginBottom: 8}}
              value={actEmail}
              onChange={(e) => setActEmail(e.target.value)}
            />

            <label className="field-lbl">Usuario (código o identificador)</label>
            <input
              id="actUsername"
              className="inp"
              type="text"
              placeholder="Ej. MDUS-001"
              style={{marginBottom: 8}}
              value={actUsername}
              onChange={(e) => setActUsername(e.target.value)}
            />

            <div className="grid-2" style={{marginBottom: 10}}>
              <button type="button" className="btn btn-green btn-sm" onClick={handleShareRequest}>
                📤 Compartir Solicitud
              </button>
              <button type="button" className="btn btn-sec btn-sm" onClick={handleEmailRequest}>
                ✉️ Solicitar Correo
              </button>
            </div>

            <label className="field-lbl">Llave de activación</label>
            <input
              id="actKey"
              className="inp mono"
              type="text"
              placeholder="Ej. MD-XXXX-XXXX"
              style={{marginBottom: 8, textTransform: 'uppercase'}}
              value={actKey}
              onChange={(e) => setActKey(e.target.value)}
            />

            <div className="grid-2" style={{marginBottom: 12}}>
              <div>
                <label className="field-lbl">Crea tu PIN</label>
                <input
                  id="actPin1"
                  className="inp"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="4-8 dígitos"
                  value={actPin1}
                  onChange={(e) => setActPin1(e.target.value)}
                />
              </div>
              <div>
                <label className="field-lbl">Confirmar PIN</label>
                <input
                  id="actPin2"
                  className="inp"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="Confirmar"
                  value={actPin2}
                  onChange={(e) => setActPin2(e.target.value)}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-pri"
              style={{width: '100%', marginBottom: 8}}
              onClick={handleCompleteActivation}
            >
              🔑 Activar Aplicación y Guardar PIN
            </button>
            <div className="grid-2">
              <button type="button" className="btn btn-sec" onClick={handleStartDemo}>
                Probar Demo (2h)
              </button>
              <button type="button" className="btn btn-sec" onClick={() => setShowActivate(false)}>
                Volver a Login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
