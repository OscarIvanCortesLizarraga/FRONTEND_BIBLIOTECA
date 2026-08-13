import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import logo1 from '../imagenes/UTSLRCCOPIA.png';
import logo2 from '../imagenes/BIS.png';
import { apiRequest, getRememberedAdminEmail, setRememberedAdminEmail } from '../utils';
import styles from './LoginPage.module.css';

function IconUser({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c.8-3.9 4-6.2 7.5-6.2s6.7 2.3 7.5 6.2" />
    </svg>
  );
}

function IconMail({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M4 7l8 6 8-6" />
    </svg>
  );
}

function IconLock({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

function IconKey({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="15" r="3.5" />
      <path d="M10.5 12.5L19 4M19 4h-3.5M19 4v3.5" />
    </svg>
  );
}

function IconEye({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

function IconEyeOff({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.6 5.7c.45-.1.92-.15 1.4-.15 6.5 0 10 6.5 10 6.5a13.6 13.6 0 0 1-3.4 4.1M6.6 6.6A13.7 13.7 0 0 0 2 12s3.5 6.5 10 6.5c1.4 0 2.66-.3 3.78-.78" />
      <path d="M9.6 9.6a2.6 2.6 0 0 0 3.7 3.7" />
    </svg>
  );
}

function IconShield({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function IconUserGear({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="8" r="3.4" />
      <path d="M4.8 19.5c.7-3.4 3.4-5.5 6.2-5.5" />
      <circle cx="17.5" cy="17.5" r="2.6" />
      <path d="M17.5 14.3v.6M17.5 19.9v.6M14.7 17.5h.6M19.7 17.5h.6M15.7 15.7l.4.4M19.1 19.1l.4.4M15.7 19.3l.4-.4M19.1 16l.4-.4" />
    </svg>
  );
}

function IconCap({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 9l10-4 10 4-10 4-10-4z" />
      <path d="M6 11v4.5c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8V11" />
    </svg>
  );
}

function IconUsers({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="8.5" r="2.6" />
      <circle cx="17" cy="9.5" r="2.2" />
      <path d="M3.5 19c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5" />
      <path d="M15.5 14.7c2.1.2 3.7 1.6 4.2 4.3" />
    </svg>
  );
}

function IconTrend({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17l5-5 4 4 8-9" />
      <path d="M14.5 7h5.5v5.5" />
    </svg>
  );
}

// Pantalla de autenticación admin con flujo de recuperación de contraseña.
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState('request');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const [recoveryInfo, setRecoveryInfo] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  useEffect(() => {
    // Recupera el correo recordado para mejorar experiencia de inicio de sesión.
    const rememberedEmail = getRememberedAdminEmail();
    if (rememberedEmail) {
      setEmail(rememberedEmail);
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setLoading(true);
      setError('');

      // Solicita token de sesión admin al backend.
      const payload = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          correo: email.trim(),
          password,
        }),
      });

      setRememberedAdminEmail(email.trim());
      onLogin(payload);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo iniciar sesion');
    } finally {
      setLoading(false);
    }
  };

  const openRecoveryMode = () => {
    // Inicializa estado para comenzar recuperación por correo.
    setIsRecoveryMode(true);
    setRecoveryStep('request');
    setRecoveryEmail(email);
    setRecoveryCode('');
    setNewPassword('');
    setRecoveryError('');
    setRecoveryInfo('');
  };

  const closeRecoveryMode = () => {
    // Regresa al modo login limpio.
    setIsRecoveryMode(false);
    setRecoveryError('');
    setRecoveryInfo('');
  };

  const handleRecoveryRequest = async (event) => {
    event.preventDefault();

    try {
      setRecoveryLoading(true);
      setRecoveryError('');
      setRecoveryInfo('');

      // Genera código de recuperación para el correo indicado.
      const payload = await apiRequest('/auth/recovery/request', {
        method: 'POST',
        body: JSON.stringify({ correo: recoveryEmail.trim() }),
      });

      let infoMessage = payload.message || 'Si el correo existe, se envio un codigo';
      if (payload.devCode) {
        infoMessage += ' Revisa tu correo para continuar con la recuperacion.';
      }

      setRecoveryInfo(infoMessage);
      setRecoveryStep('reset');
    } catch (requestError) {
      setRecoveryError(requestError.message || 'No se pudo generar el codigo');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleRecoveryReset = async (event) => {
    event.preventDefault();

    try {
      setRecoveryLoading(true);
      setRecoveryError('');
      setRecoveryInfo('');

      // Valida código y actualiza contraseña del usuario.
      const payload = await apiRequest('/auth/recovery/reset', {
        method: 'POST',
        body: JSON.stringify({
          correo: recoveryEmail.trim(),
          codigo: recoveryCode.trim(),
          newPassword,
        }),
      });

      setRecoveryInfo(payload.message || 'Contrasena actualizada. Ya puedes iniciar sesion.');
      setEmail(recoveryEmail.trim());
      setIsRecoveryMode(false);
      setRecoveryStep('request');
      setRecoveryCode('');
      setNewPassword('');
    } catch (requestError) {
      setRecoveryError(requestError.message || 'No se pudo actualizar la contrasena');
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.topActionsFloating}>
        <Link className={styles.ghostButton} to="/">Volver a bienvenida</Link>
      </div>

      <div className={styles.shell}>
        <aside className={styles.brandPanel}>
          <div className={styles.brandOverlay} />
          <div className={styles.brandWave} aria-hidden="true">
            <svg viewBox="0 0 600 220" preserveAspectRatio="none">
              <path d="M0,90 C160,10 360,190 600,70 L600,220 L0,220 Z" />
            </svg>
          </div>
          <div className={styles.brandBottom}>
            <span className={styles.brandTagBar} />
            <p className={styles.brandTagline}>Sistema Integral de Biblioteca</p>
          </div>
        </aside>

        <div className={styles.formPanel}>
          <section className={styles.card}>
          <div className={styles.avatar}>
            <img src={logo1} alt="Logo UTSLRC" className={styles.avatarLogo} />
          </div>

          <h1 className={styles.title}>
            {isRecoveryMode
              ? (recoveryStep === 'request' ? 'Recuperar contraseña' : 'Restablecer contraseña')
              : (<>Login <span className={styles.titleAccent}>Administrativo</span></>)}
          </h1>
          <p className={styles.subtitle}>Universidad Tecnológica de<br />San Luis Río Colorado</p>
          <div className={styles.divider} />

          {isRecoveryMode ? (
            <form
              className={styles.form}
              onSubmit={recoveryStep === 'request' ? handleRecoveryRequest : handleRecoveryReset}
            >
              <label htmlFor="recovery-email">Correo</label>
              <div className={styles.inputWithIcon}>
                <IconMail className={styles.inputIcon} />
                <input
                  id="recovery-email"
                  type="email"
                  value={recoveryEmail}
                  onChange={(event) => setRecoveryEmail(event.target.value)}
                  placeholder="correo@ejemplo.com"
                  autoComplete="email"
                  required
                />
              </div>

              {recoveryStep === 'reset' ? (
                <>
                  <label htmlFor="recovery-code">Código de recuperación</label>
                  <div className={styles.inputWithIcon}>
                    <IconKey className={styles.inputIcon} />
                    <input
                      id="recovery-code"
                      type="text"
                      value={recoveryCode}
                      onChange={(event) => setRecoveryCode(event.target.value)}
                      placeholder="000000"
                      required
                    />
                  </div>

                  <label htmlFor="new-password">Nueva contraseña</label>
                  <div className={styles.inputWithIcon}>
                    <IconLock className={styles.inputIcon} />
                    <input
                      id="new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="Mínimo 8 caracteres"
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeToggle}
                      onClick={() => setShowNewPassword((value) => !value)}
                      aria-label={showNewPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showNewPassword ? <IconEyeOff className={styles.icon} /> : <IconEye className={styles.icon} />}
                    </button>
                  </div>
                </>
              ) : null}

              {recoveryError ? <p className={styles.error}>{recoveryError}</p> : null}
              {recoveryInfo ? <p className={styles.info}>{recoveryInfo}</p> : null}

              <button className={styles.primaryButton} type="submit" disabled={recoveryLoading}>
                <IconLock className={styles.icon} />
                {recoveryLoading
                  ? 'Procesando...'
                  : recoveryStep === 'request'
                    ? 'Enviar código'
                    : 'Cambiar contraseña'}
              </button>

              <button className={styles.linkButton} type="button" onClick={closeRecoveryMode}>
                ← Volver al login
              </button>
            </form>
          ) : (
            <form className={styles.form} onSubmit={handleSubmit}>
              <label htmlFor="email">Usuario</label>
              <div className={styles.inputWithIcon}>
                <IconUser className={styles.inputIcon} />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Ingresa tu usuario"
                  autoComplete="email"
                  required
                />
              </div>

              <label htmlFor="password">Contraseña</label>
              <div className={styles.inputWithIcon}>
                <IconLock className={styles.inputIcon} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Ingresa tu contraseña"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className={styles.eyeToggle}
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <IconEyeOff className={styles.icon} /> : <IconEye className={styles.icon} />}
                </button>
              </div>

              <div className={styles.rowOnlyLink}>
                <button className={styles.linkButton} type="button" onClick={openRecoveryMode}>
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              {error ? <p className={styles.error}>{error}</p> : null}

              <button className={styles.primaryButton} type="submit" disabled={loading}>
                <IconLock className={styles.icon} />
                {loading ? 'Validando...' : 'Iniciar sesión'}
              </button>
            </form>
          )}

          <div className={styles.security}>
            <span className={styles.securityLine} />
            <span className={styles.securityText}><IconShield className={styles.icon} /> Acceso exclusivo para personal autorizado</span>
            <span className={styles.securityLine} />
          </div>
        </section>

          <p className={styles.footer}>© {new Date().getFullYear()} Universidad Tecnológica de San Luis Río Colorado</p>
        </div>
      </div>
    </main>
  );
}

export default LoginPage;
