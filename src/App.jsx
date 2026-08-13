import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import logo1 from './imagenes/UTSLRC.png';
import logo2 from './imagenes/BIS.png';
import HomePage from './components/HomePage';
import EntryScreen from './components/EntryScreen';
import ExitScreen from './components/ExitScreen';
import Overview from './components/Overview';
import ListScreen from './components/ListScreen';
import LoginPage from './components/LoginPage';
import DataImportScreen from './components/DataImportScreen';
import { apiRequest, clearAdminToken, getAdminToken, setAdminToken } from './utils';
import { LibraryRecordsContext } from './lib/context';

// Componente raíz: define rutas públicas, de biblioteca y de administrador.
function App() {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isAuthResolved, setIsAuthResolved] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // Valida si el token guardado sigue siendo válido contra /auth/me.
    async function validateAdminSession() {
      const token = getAdminToken();

      if (!token) {
        if (!cancelled) {
          setIsAdminAuthenticated(false);
          setIsAuthResolved(true);
        }
        return;
      }

      try {
        await apiRequest('/auth/me');
        if (!cancelled) {
          setIsAdminAuthenticated(true);
          setIsAuthResolved(true);
        }
      } catch (requestError) {
        if (requestError?.status === 401) {
          clearAdminToken();
          if (!cancelled) {
            setIsAdminAuthenticated(false);
            setIsAuthResolved(true);
          }
          return;
        }

        if (!cancelled) {
          // Si hay una falla temporal de red/backend, mantenemos la sesión local.
          setIsAdminAuthenticated(true);
          setIsAuthResolved(true);
        }
      }
    }

    validateAdminSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = (payload) => {
    // Guarda el token en almacenamiento local y habilita sesión admin.
    setAdminToken(payload?.token || '');
    setIsAdminAuthenticated(true);
  };

  const handleLogout = () => {
    // Cierra la sesión admin local.
    clearAdminToken();
    setIsAdminAuthenticated(false);
  };

  return (
    <Routes>
      <Route
        path="/login"
        element={
          !isAuthResolved
            ? <AuthCheckingScreen />
            : (isAdminAuthenticated ? <Navigate to="/admin/lista" replace /> : <LoginPage onLogin={handleLogin} />)
        }
      />
      <Route path="/" element={<HomePage isAdminAuthenticated={isAdminAuthenticated} />} />
      <Route
        path="/bienvenida"
        element={<Navigate to="/" replace />}
      />
      <Route
        path="/biblioteca/*"
        element={
          <LibraryShell isAdminAuthenticated={isAdminAuthenticated} />
        }
      />
      <Route
        path="/admin/*"
        element={
          <AdminShell
            isAdminAuthenticated={isAdminAuthenticated}
            isAuthResolved={isAuthResolved}
            onAdminLogout={handleLogout}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// Pantalla temporal mientras se valida sesión al cargar la app.
function AuthCheckingScreen() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#1f2937' }}>
      <p>Validando sesión...</p>
    </main>
  );
}

// Shell del módulo Biblioteca (entradas/salidas y resumen operativo).
function LibraryShell({ isAdminAuthenticated }) {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const isLibraryAdmin = true;

  useEffect(() => {
    let cancelled = false;

    // Carga registros para alimentar resumen y pantallas de operación.
    async function loadRecords() {
      try {
        setLoading(true);
        const data = await apiRequest('/entradas');
        if (!cancelled) {
          setRecords(data);
          setError('');
        }
      } catch (requestError) {
        if (!cancelled) {
          setRecords([]);
          setError(requestError.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRecords();
    return () => { cancelled = true; };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <LibraryRecordsContext.Provider value={{ records, setRecords, loading, error }}>
      <div className={`app-shell ${menuOpen ? 'sidebar-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>

        {/* ── Sidebar ── */}
        <aside className={`sidebar ${menuOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>

          {/* Cabecera móvil (botón cerrar) */}
          <div className="sidebar-mobile-header">
            <button className="menu-button close" type="button" aria-label="Cerrar menú" onClick={closeMenu}>
              ×
            </button>
          </div>

          {/* Logos */}
          <div className="sidebar-brand">
            <Link to="/" className="brand-link" onClick={closeMenu}>
              <img src={logo1} alt="Logo UTSLRC" className="brand-logo" />
            </Link>
            <img src={logo2} alt="Logo BIS" className="brand-logo brand-logo-secondary" />
          </div>

          {/* Navegación */}
          <nav className="sidebar-nav">
            {isLibraryAdmin ? (
              <>
                <NavLink
                  end
                  to="/biblioteca"
                  data-label="Inicio"
                  onClick={closeMenu}
                  className={({ isActive }) => isActive ? 'sidebar-item active' : 'sidebar-item'}
                >
                  <span className="nav-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                    </svg>
                  </span>
                  <span className="nav-label">Inicio</span>
                </NavLink>

                <NavLink
                  to="/biblioteca/entrada"
                  data-label="Entradas"
                  onClick={closeMenu}
                  className={({ isActive }) => isActive ? 'sidebar-item active' : 'sidebar-item'}
                >
                  <span className="nav-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                      <polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>
                    </svg>
                  </span>
                  <span className="nav-label">Entradas</span>
                </NavLink>

                <NavLink
                  to="/biblioteca/salida"
                  data-label="Salidas"
                  onClick={closeMenu}
                  className={({ isActive }) => isActive ? 'sidebar-item active' : 'sidebar-item'}
                >
                  <span className="nav-icon" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                      <polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
                    </svg>
                  </span>
                  <span className="nav-label">Salidas</span>
                </NavLink>
              </>
            ) : null}

          </nav>

        </aside>

        {/* Botón colapsar — solo desktop, en el borde del sidebar */}
        <button
          className="collapse-toggle"
          type="button"
          onClick={() => setCollapsed(c => !c)}
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          <span className="collapse-arrow">{collapsed ? '›' : '‹'}</span>
        </button>

        {/* Backdrop móvil */}
        <div className={`sidebar-backdrop ${menuOpen ? 'visible' : ''}`} onClick={closeMenu} />

        {/* ── Área de contenido ── */}
        <div className="content-area">
          <header className="app-header">
            {/* Botón hamburguesa móvil */}
            <button
              className="menu-button mobile-only"
              type="button"
              aria-label="Abrir menú"
              onClick={() => setMenuOpen(true)}
            >
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </button>

            <div className="header-left">
              <div>
                <p className="section-label">Sistema Integral de Biblioteca</p>
                <h2>REGISTRO</h2>
              </div>
            </div>

            <div className="header-actions">
              <button className="ghost-button" type="button" onClick={() => navigate('/')}>
                Volver a bienvenida
              </button>
            </div>
          </header>

          <div className="app-body">
            <Routes>
              {isLibraryAdmin ? <Route path="/" element={<Overview />} /> : null}
              {isLibraryAdmin ? <Route path="entrada" element={<EntryScreen />} /> : null}
              {isLibraryAdmin ? <Route path="salida" element={<ExitScreen />} /> : null}
              <Route path="*" element={<Navigate to="/biblioteca" replace />} />
            </Routes>
          </div>
        </div>

      </div>
    </LibraryRecordsContext.Provider>
  );
}

// Shell del módulo Admin (lista y carga de datos con autenticación requerida).
function AdminShell({ isAdminAuthenticated, isAuthResolved, onAdminLogout }) {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // Carga registros cuando hay sesión admin activa.
    async function loadRecords() {
      try {
        setLoading(true);
        const data = await apiRequest('/entradas');
        if (!cancelled) {
          setRecords(data);
          setError('');
        }
      } catch (requestError) {
        if (!cancelled) {
          setRecords([]);
          setError(requestError.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (isAdminAuthenticated) {
      loadRecords();
    }

    return () => { cancelled = true; };
  }, [isAdminAuthenticated]);

  if (!isAuthResolved) {
    return <AuthCheckingScreen />;
  }

  if (!isAdminAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  function handleAdminLogout() {
    // Cierra sesión admin y regresa a bienvenida.
    onAdminLogout();
    navigate('/');
  }

  const closeMenu = () => setMenuOpen(false);

  return (
    <LibraryRecordsContext.Provider value={{ records, setRecords, loading, error }}>
      <div className={`app-shell ${menuOpen ? 'sidebar-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <aside className={`sidebar ${menuOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}>
          <div className="sidebar-mobile-header">
            <button className="menu-button close" type="button" aria-label="Cerrar menú" onClick={closeMenu}>
              ×
            </button>
          </div>

          <div className="sidebar-brand">
            <Link to="/" className="brand-link" onClick={closeMenu}>
              <img src={logo1} alt="Logo UTSLRC" className="brand-logo" />
            </Link>
            <img src={logo2} alt="Logo BIS" className="brand-logo brand-logo-secondary" />
          </div>

          <nav className="sidebar-nav">
            <NavLink
              to="/admin/lista"
              data-label="Lista"
              onClick={closeMenu}
              className={({ isActive }) => isActive ? 'sidebar-item active' : 'sidebar-item'}
            >
              <span className="nav-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
                  <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
                  <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
                </svg>
              </span>
              <span className="nav-label">Lista</span>
            </NavLink>

            <NavLink
              to="/admin/carga-datos"
              data-label="Carga BD"
              onClick={closeMenu}
              className={({ isActive }) => isActive ? 'sidebar-item active' : 'sidebar-item'}
            >
              <span className="nav-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3v12"/>
                  <path d="M7 10l5 5 5-5"/>
                  <path d="M4 21h16"/>
                </svg>
              </span>
              <span className="nav-label">Carga BD</span>
            </NavLink>
          </nav>
        </aside>

        <button
          className="collapse-toggle"
          type="button"
          onClick={() => setCollapsed(c => !c)}
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          <span className="collapse-arrow">{collapsed ? '›' : '‹'}</span>
        </button>

        <div className={`sidebar-backdrop ${menuOpen ? 'visible' : ''}`} onClick={closeMenu} />

        <div className="content-area">
          <header className="app-header">
            <button
              className="menu-button mobile-only"
              type="button"
              aria-label="Abrir menú"
              onClick={() => setMenuOpen(true)}
            >
              <span className="hamburger-line" />
              <span className="hamburger-line" />
              <span className="hamburger-line" />
            </button>

            <div className="header-left">
              <div>
                <p className="section-label">Sistema Integral de Biblioteca</p>
                <h2>ADMINISTRADOR</h2>
              </div>
            </div>

            <div className="header-actions">
              <button className="ghost-button" type="button" onClick={() => navigate('/')}>
                Volver a bienvenida
              </button>
              <button className="ghost-button danger-ghost" type="button" onClick={handleAdminLogout}>
                Cerrar sesión admin
              </button>
            </div>
          </header>

          <div className="app-body">
            <Routes>
              <Route path="/" element={<Navigate to="/admin/lista" replace />} />
              <Route path="lista" element={<ListScreen />} />
              <Route path="carga-datos" element={<DataImportScreen />} />
              <Route path="*" element={<Navigate to="/admin/lista" replace />} />
            </Routes>
          </div>
        </div>
      </div>
    </LibraryRecordsContext.Provider>
  );
}

export default App;