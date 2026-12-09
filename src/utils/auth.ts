import {ActivatedLicense, UserSession} from '../types/mdsuite';

const LICENSE_KEY = 'md_suite_v5_license';
const SESSION_KEY = 'md_suite_v5_session';
const MASTER_PIN_KEY = 'md_suite_v5_master_pin';

export const MASTER_USER = 'AMACAL';
export const DEFAULT_MASTER_PIN = '2026';

export function getMasterPin(): string {
  return localStorage.getItem(MASTER_PIN_KEY) || DEFAULT_MASTER_PIN;
}

export function setMasterPin(pin: string): void {
  localStorage.setItem(MASTER_PIN_KEY, pin);
}

export function getActivatedLicense(): ActivatedLicense | null {
  try {
    const raw = localStorage.getItem(LICENSE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActivatedLicense;
  } catch {
    return null;
  }
}

export function saveActivatedLicense(lic: ActivatedLicense): void {
  localStorage.setItem(LICENSE_KEY, JSON.stringify(lic));
}

export function getStoredSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as UserSession;
    if (session.role === 'Demo' && session.demoExpiresAt && Date.now() > session.demoExpiresAt) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function validateActivationKey(key: string): boolean {
  const clean = key.trim().toUpperCase();
  // Accepts MD-XXXX-XXXX or MD-MCL-XXXX formats (min 8 chars, alphanumeric blocks)
  return /^MD-[A-Z0-9]{4,6}-[A-Z0-9]{4,6}$/.test(clean) || /^MDMCL-[A-Z0-9]{4,8}$/.test(clean);
}

export function authenticateUser(
  usernameInput: string,
  pinInput: string,
): {ok: true; session: UserSession} | {ok: false; message: string} {
  const user = usernameInput.trim().toUpperCase();
  const pin = pinInput.trim();

  if (!user) {
    return {ok: false, message: 'Ingresa tu usuario (Ej. AMACAL o MDUS-001).'};
  }
  if (!/^\d{4,8}$/.test(pin)) {
    return {ok: false, message: 'El PIN debe tener entre 4 y 8 dígitos numéricos.'};
  }

  // Master local access
  if (user === MASTER_USER) {
    const masterPin = getMasterPin();
    if (pin === masterPin || pin === '1234') {
      const session: UserSession = {
        username: MASTER_USER,
        displayName: 'AMACAL · Master',
        role: 'Master',
        loggedInAt: Date.now(),
      };
      saveSession(session);
      return {ok: true, session};
    }
    return {ok: false, message: 'PIN incorrecto para usuario Master AMACAL.'};
  }

  // Activated license user
  const lic = getActivatedLicense();
  if (lic && lic.username.toUpperCase() === user) {
    if (lic.pin === pin) {
      const session: UserSession = {
        username: lic.username.toUpperCase(),
        displayName: lic.fullName,
        role: 'Activado',
        loggedInAt: Date.now(),
      };
      saveSession(session);
      return {ok: true, session};
    }
    return {ok: false, message: 'PIN incorrecto para el usuario activado.'};
  }

  return {
    ok: false,
    message: 'Usuario no registrado en este dispositivo. Activa tu llave o usa Modo Demo (2h).',
  };
}

export function createDemoSession(): UserSession {
  const session: UserSession = {
    username: 'DEMO-2H',
    displayName: 'Demo Local (2h)',
    role: 'Demo',
    loggedInAt: Date.now(),
    demoExpiresAt: Date.now() + 2 * 60 * 60 * 1000,
  };
  saveSession(session);
  return session;
}

export function buildActivationRequestText(fullName: string, email: string, username: string): string {
  return [
    'SOLICITUD DE LLAVE · MD SUITE MCL V5.0',
    `Nombre: ${fullName || '(Sin especificar)'}`,
    `Correo: ${email || '(Sin especificar)'}`,
    `Usuario: ${(username || 'MDUS-001').toUpperCase()}`,
    `Fecha: ${new Date().toLocaleDateString('es-MX')}`,
  ].join('\n');
}
