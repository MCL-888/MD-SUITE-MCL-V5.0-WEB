import {useCallback, useEffect, useRef, useState} from 'react';
import {CatalogTab} from './components/CatalogTab';
import {ClientsTab} from './components/ClientsTab';
import {DashboardTab} from './components/DashboardTab';
import {LoginGate} from './components/LoginGate';
import {MdvTab} from './components/MdvTab';
import {getPriceForTier, OrdersTab} from './components/OrdersTab';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {ToolsTab} from './components/ToolsTab';
import {
  CLIENTES_INICIALES,
  PEDIDOS_INICIALES,
  REFACCIONES_INICIALES,
  VISITAS_INICIALES,
} from './data/seedData';
import {
  CartItem,
  ClientRecord,
  OrderRecord,
  OrderStatus,
  PartRecord,
  TabId,
  ThemeMode,
  UserSession,
  VisitLog,
} from './types/mdsuite';
import {clearSession, getStoredSession} from './utils/auth';

const STORAGE_KEYS = {
  theme: 'md_suite_v5_theme',
  clients: 'md_suite_v5_clients',
  parts: 'md_suite_v5_parts',
  orders: 'md_suite_v5_orders',
  visits: 'md_suite_v5_visits',
  cart: 'md_suite_v5_cart',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const NAV_ITEMS: Array<{id: TabId; label: string; icon: string}> = [
  {id: 'inicio', label: 'Inicio', icon: '🏠'},
  {id: 'catalogo', label: 'Catálogo', icon: '⚙️'},
  {id: 'pedidos', label: 'Pedidos', icon: '🧾'},
  {id: 'clientes', label: 'Clientes', icon: '👥'},
  {id: 'mdvor', label: 'MDVOR', icon: '📊'},
  {id: 'herramientas', label: 'Ajustes', icon: '🛠️'},
];

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() =>
    localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light',
  );
  const [session, setSession] = useState<UserSession | null>(() => getStoredSession());
  const [activeTab, setActiveTab] = useState<TabId>('inicio');

  const [clients, setClients] = useState<ClientRecord[]>(() =>
    loadStored(STORAGE_KEYS.clients, CLIENTES_INICIALES),
  );
  const [parts, setParts] = useState<PartRecord[]>(() =>
    loadStored(STORAGE_KEYS.parts, REFACCIONES_INICIALES),
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadStored(STORAGE_KEYS.orders, PEDIDOS_INICIALES),
  );
  const [visits, setVisits] = useState<VisitLog[]>(() =>
    loadStored(STORAGE_KEYS.visits, VISITAS_INICIALES),
  );
  const [cart, setCart] = useState<CartItem[]>(() => loadStored(STORAGE_KEYS.cart, []));
  const [selectedOrderClientId, setSelectedOrderClientId] = useState<string>(
    () => clients[0]?.id || 'cli-1',
  );

  const [showInfoModal, setShowInfoModal] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const [demoRemaining, setDemoRemaining] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  // Sync theme attribute and meta theme-color
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem(STORAGE_KEYS.theme, theme);
    const meta = document.getElementById('metaThemeColor');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#060E1C' : '#091E3A');
    }
  }, [theme]);

  // Persist operational data in localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.clients, JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(parts));
  }, [parts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.visits, JSON.stringify(visits));
  }, [visits]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart]);

  // Monitor 2h demo countdown
  useEffect(() => {
    if (!session || session.role !== 'Demo' || !session.demoExpiresAt) {
      setDemoRemaining('');
      return;
    }
    const updateTimer = () => {
      const diff = (session.demoExpiresAt || 0) - Date.now();
      if (diff <= 0) {
        clearSession();
        setSession(null);
        showToast('La sesión Demo (2h) ha expirado.');
        return;
      }
      const mins = Math.ceil(diff / 60000);
      setDemoRemaining(`${mins}m`);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 30000);
    return () => window.clearInterval(id);
  }, [session, showToast]);

  const toggleThemeQuick = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleAddToCartFromCatalog = (part: PartRecord) => {
    const cli = clients.find((c) => c.id === selectedOrderClientId) || clients[0];
    const tier = cli?.listaPrecio || 'Mayorista';
    const unitPrice = getPriceForTier(part, tier);
    setCart((prev) => {
      const existing = prev.find((i) => i.partId === part.id);
      if (existing) {
        return prev.map((i) => (i.partId === part.id ? {...i, cantidad: i.cantidad + 1} : i));
      }
      return [
        ...prev,
        {
          partId: part.id,
          sku: part.sku,
          descripcion: part.descripcion,
          marca: part.marca,
          cantidad: 1,
          precioUnitario: unitPrice,
        },
      ];
    });
    showToast(`Agregado ${part.sku} al pedido (${tier})`);
  };

  const handleCreateOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    // Update client sales and stock locally
    setClients((prev) =>
      prev.map((c) =>
        c.id === order.clienteId
          ? {
              ...c,
              compraMes: Math.round(c.compraMes + order.total),
              ultimaCompra: order.fecha,
            }
          : c,
      ),
    );
    setParts((prev) =>
      prev.map((p) => {
        const sold = order.items.find((it) => it.partId === p.id);
        return sold ? {...p, stock: Math.max(0, p.stock - sold.cantidad)} : p;
      }),
    );
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? {...o, estatus: status} : o)));
  };

  const handleRecordPayment = (clientId: string, amount: number, note: string) => {
    const cli = clients.find((c) => c.id === clientId);
    if (!cli) return;
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId ? {...c, saldo: Math.max(0, c.saldo - amount)} : c,
      ),
    );
    setVisits((prev) => [
      {
        id: `vis-${Date.now()}`,
        fecha: new Date().toLocaleString('es-MX', {dateStyle: 'short', timeStyle: 'short'}),
        clienteId: clientId,
        clienteNombre: cli.nombre,
        tipo: 'Cobranza',
        nota: note,
        montoCobrado: amount,
      },
      ...prev,
    ]);
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setShowInfoModal(false);
    showToast('Sesión cerrada');
  };

  const handleResetDemoData = () => {
    setClients(CLIENTES_INICIALES);
    setParts(REFACCIONES_INICIALES);
    setOrders(PEDIDOS_INICIALES);
    setVisits(VISITAS_INICIALES);
    setCart([]);
    showToast('Base de datos local restablecida');
  };

  if (!session) {
    return (
      <>
        <LoginGate
          onSuccess={(s) => {
            setSession(s);
            setActiveTab('inicio');
          }}
          onToggleTheme={toggleThemeQuick}
          showToast={showToast}
        />
        <OfflineIndicator />
        {toastMsg && (
          <div id="toastEl" className="toast">
            {toastMsg}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div id="mainApp" className="app-shell">
        <header className="topbar no-print">
          <div className="brand-row">
            <div className="md-badge">MD</div>
            <div style={{minWidth: 0}}>
              <div className="brand-title">MD SUITE MCL V5.0</div>
              <div className="brand-subrow">
                <span id="topUserBadge" className="user-pill">
                  {session.role === 'Demo' ? `Demo ${demoRemaining}` : session.username}
                </span>
                <span className="secure-pill hide-wide">🛡️ Local · Seguro</span>
              </div>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="secure-pill show-wide">🛡️ Local · Seguro</span>
            <div className="show-wide">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              className="clients-pill"
              onClick={() => setActiveTab('clientes')}
              title="Ir a Clientes"
            >
              <span className="dot" />
              <span id="topClientsCount">{clients.length}</span>
              <span className="show-wide" style={{fontWeight: 600, color: '#DBEAFE'}}>
                clientes
              </span>
            </button>
            <button
              type="button"
              id="themeToggleBtn"
              className="icon-circle-btn"
              onClick={toggleThemeQuick}
              title="Cambiar tema claro u oscuro"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
            <button
              type="button"
              className="icon-circle-btn"
              onClick={() => setShowInfoModal(true)}
              title="Información de la aplicación"
            >
              ⋮
            </button>
          </div>
        </header>

        <div className="main-body">
          <aside id="navRail" className="nav-rail no-print">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="ico">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </aside>

          <main id="tabContent" className="content-scroll">
            {activeTab === 'inicio' && (
              <DashboardTab
                session={session}
                clients={clients}
                parts={parts}
                orders={orders}
                onNavigate={setActiveTab}
                onSelectClientForOrder={(clientId) => {
                  setSelectedOrderClientId(clientId);
                  setActiveTab('pedidos');
                }}
              />
            )}
            {activeTab === 'catalogo' && (
              <CatalogTab
                parts={parts}
                onAddToCart={handleAddToCartFromCatalog}
                onAddPart={(part) => setParts((prev) => [part, ...prev])}
                onImportParts={(imported) => setParts((prev) => [...imported, ...prev])}
                showToast={showToast}
              />
            )}
            {activeTab === 'pedidos' && (
              <OrdersTab
                clients={clients}
                parts={parts}
                orders={orders}
                cart={cart}
                selectedClientId={selectedOrderClientId}
                onSelectClientId={setSelectedOrderClientId}
                onUpdateCart={setCart}
                onCreateOrder={handleCreateOrder}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                showToast={showToast}
              />
            )}
            {activeTab === 'clientes' && (
              <ClientsTab
                clients={clients}
                visits={visits}
                onAddClient={(client) => setClients((prev) => [client, ...prev])}
                onImportClients={(imported) => setClients((prev) => [...imported, ...prev])}
                onRecordPayment={handleRecordPayment}
                onAddVisit={(v) => setVisits((prev) => [v, ...prev])}
                onStartOrderForClient={(clientId) => {
                  setSelectedOrderClientId(clientId);
                  setActiveTab('pedidos');
                }}
                showToast={showToast}
              />
            )}
            {activeTab === 'mdvor' && (
              <MdvTab clients={clients} orders={orders} showToast={showToast} />
            )}
            {activeTab === 'herramientas' && (
              <ToolsTab
                session={session}
                theme={theme}
                clients={clients}
                parts={parts}
                orders={orders}
                onToggleTheme={toggleThemeQuick}
                onResetDemoData={handleResetDemoData}
                onRestoreBackup={(data) => {
                  if (data.clients) setClients(data.clients);
                  if (data.parts) setParts(data.parts);
                  if (data.orders) setOrders(data.orders);
                }}
                onLogout={handleLogout}
                showToast={showToast}
              />
            )}
          </main>
        </div>

        <nav id="navBar" className="nav-bar no-print">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <span className="ico">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* App Info Modal */}
      {showInfoModal && (
        <div
          id="modalRoot"
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInfoModal(false);
          }}
        >
          <div id="modalBody" className="modal-card">
            <div className="sec-head">
              <h3 className="sec-title">MD SUITE MCL V5.0 · Refacciones MD</h3>
              <button type="button" className="btn btn-sec btn-sm" onClick={() => setShowInfoModal(false)}>
                ✕
              </button>
            </div>
            <div className="subcard" style={{fontSize: 13, lineHeight: 1.55}}>
              <div><strong>Versión:</strong> MCL V5.0 PWA Offline</div>
              <div><strong>Usuario:</strong> {session.displayName} ({session.role})</div>
              <div><strong>Registros locales:</strong> {clients.length} clientes · {parts.length} refacciones · {orders.length} pedidos</div>
              <div><strong>Soporte / Llaves:</strong> 9616996331 · alberto.macalb@gmail.com</div>
            </div>
            <div style={{marginBottom: 10}}>
              <PWAInstallButton />
            </div>
            <div className="grid-2">
              <button
                type="button"
                className="btn btn-sec"
                onClick={() => {
                  setShowInfoModal(false);
                  setActiveTab('herramientas');
                }}
              >
                🛠️ Ajustes y Respaldo
              </button>
              <button type="button" className="btn btn-danger" onClick={handleLogout}>
                🔒 Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />

      {toastMsg && (
        <div id="toastEl" className="toast">
          {toastMsg}
        </div>
      )}
    </>
  );
}
