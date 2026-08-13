const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://107.20.29.134/api').replace(/\/$/, '');
const ADMIN_TOKEN_KEY = 'biblioteca_admin_token';
const ADMIN_EMAIL_KEY = 'biblioteca_admin_email';

// Lee token admin del almacenamiento local.
export function getAdminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

// Guarda o elimina token admin en almacenamiento local.
export function setAdminToken(token) {
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in private mode/restricted contexts.
  }
}

export function clearAdminToken() {
  setAdminToken('');
}

// Guarda el correo admin para autocompletar en próximos accesos.
export function setRememberedAdminEmail(email) {
  try {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (cleanEmail) {
      localStorage.setItem(ADMIN_EMAIL_KEY, cleanEmail);
    } else {
      localStorage.removeItem(ADMIN_EMAIL_KEY);
    }
  } catch {
    // Ignore storage errors in private mode/restricted contexts.
  }
}

// Recupera el correo admin recordado en el navegador.
export function getRememberedAdminEmail() {
  try {
    return localStorage.getItem(ADMIN_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

// Agrega encabezado Authorization cuando hay token activo.
export function buildAuthHeaders(baseHeaders = {}) {
  const token = getAdminToken();

  if (!token) {
    return baseHeaders;
  }

  return {
    ...baseHeaders,
    Authorization: `Bearer ${token}`,
  };
}

// Cliente HTTP base del frontend para la API.
export async function apiRequest(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: buildAuthHeaders(headers),
    ...options,
  });

  let payload = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const requestError = new Error(payload?.message || `Error ${response.status}`);
    requestError.status = response.status;
    throw requestError;
  }

  return payload;
}

// Utilidades de formato para fechas, horas y agrupaciones de registros.
export function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  if (Number.isNaN(date.getTime())) {
    return 'Fecha inválida';
  }

  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function formatTime(timestamp) {
  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(timestamp));
}

export function formatShortDateTime(timestamp) {
  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(new Date(timestamp));
}

// Crea una estructura de registro temporal en frontend.
export function createRecord({ type, matricula, reason }) {
  const now = new Date();

  return {
    id: crypto.randomUUID(),
    dateKey: formatDateKey(now),
    entryTime: now.toISOString(),
    exitTime: null,
    type,
    matricula,
    reason,
    status: 'inside',
  };
}

export function groupRecordsByDate(records) {
  return [...records].reduce((groups, record) => {
    if (!groups[record.dateKey]) {
      groups[record.dateKey] = [];
    }

    groups[record.dateKey].push(record);
    return groups;
  }, {});
}

// Helpers for week/month grouping
function getISOWeekYear(date) {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  // Set to nearest Thursday: current date + 4 - current day number
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp - yearStart) / 86400000 + 1) / 7);
  return { year: tmp.getUTCFullYear(), week: weekNo };
}

export function groupRecordsByWeek(records) {
  return [...records].reduce((groups, record) => {
    const d = new Date(record.entryTime || record.exitTime || (record.dateKey + 'T00:00:00'));
    const wy = getISOWeekYear(d);
    const key = `${wy.year}-W${String(wy.week).padStart(2, '0')}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(record);
    return groups;
  }, {});
}

export function groupRecordsByMonth(records) {
  return [...records].reduce((groups, record) => {
    const d = new Date(record.entryTime || record.exitTime || (record.dateKey + 'T00:00:00'));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(record);
    return groups;
  }, {});
}

export function formatWeekDisplay(weekKey) {
  // weekKey: YYYY-Www
  const [yearPart, weekPart] = weekKey.split('-W');
  const year = Number(yearPart);
  const week = Number(weekPart);
  // Compute Monday of that ISO week
  const simple = new Date(Date.UTC(year, 0, 1 + (week - 1) * 7));
  const day = simple.getUTCDay();
  const isoDow = day === 0 ? 7 : day;
  const monday = new Date(simple);
  monday.setUTCDate(simple.getUTCDate() - (isoDow - 1));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const mondayStr = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' }).format(monday);
  const sundayStr = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short' }).format(sunday);
  return `Semana — ${mondayStr} → ${sundayStr} ${year}`;
}

export function formatMonthDisplay(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const d = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('es-MX', { year: 'numeric', month: 'long' }).format(d);
}

export default null;
