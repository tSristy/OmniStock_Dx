// Colors come from palette.js (single source of truth, shared with tailwind.config.js).
// Use `colors.*` only where a class can't reach (icon colors, gradients, native shadows);
// everywhere else use Tailwind classes such as bg-brand-600.
const palette = require('./palette');
export const CURRENCY = '৳';

export const colors = {
  white: '#ffffff',
  slate50: '#f8fafc', slate100: '#f1f5f9', slate200: '#e2e8f0', slate300: '#cbd5e1',
  slate400: '#94a3b8', slate500: '#64748b', slate600: '#475569', slate900: '#0f172a',
  brand50: palette.brand[50], brand100: palette.brand[100], brand200: palette.brand[200],
  brand500: palette.brand[500], brand600: palette.brand[600], brand700: palette.brand[700], brand900: palette.brand[900],
  blue50: '#eff6ff', blue100: '#dbeafe', blue200: '#bfdbfe', blue300: '#93c5fd',
  blue500: '#3b82f6', blue600: '#2563eb', blue700: '#1d4ed8', blue900: '#0b1f5c',
  slate800: '#1e293b',
  success: palette.status.success, warn: palette.status.warning, danger: palette.status.danger,
};

export const cardShadow = {
  shadowColor: '#0f172a',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.06,
  shadowRadius: 3,
  elevation: 1,
};

export const bigShadow = (color = '#0f172a') => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.25,
  shadowRadius: 15,
  elevation: 8,
});

export const money = (n, decimals) => {
  const v = Number(n) || 0;
  const fixed = decimals ? v.toFixed(decimals) : String(Math.round(v * 100) / 100);
  const [i, d] = fixed.split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : '');
};
export const cur = (n, decimals) => `${CURRENCY}${money(n, decimals)}`;

// yyyy-mm-dd in local time (toISOString would shift the day in UTC)
export const toYMD = (date) => {
  const p = (x) => String(x).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Accepts a plain date ("2026-12-06") or a full timestamp ("2026-12-05T18:00:00Z").
// A timestamp is shown in the phone's own time zone, so 18:00 UTC on the 5th is the 6th in Bangladesh.
export const formatDate = (value) => {
  if (value === undefined || value === null || value === '') return '';
  const str = String(value);
  let y, m, d;
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    [y, m, d] = str.split('-').map(Number);
  } else {
    const dt = new Date(str);
    if (Number.isNaN(dt.getTime())) return str;
    y = dt.getFullYear(); m = dt.getMonth() + 1; d = dt.getDate();
  }
  return `${d} ${MONTHS[m - 1]} ${y}`;
};


export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('') || '?';
export const NAV_HEIGHT = 64;

// Most units a customer may order of a product (null = backend only says in/out of stock)
export const maxQty = (p) => (p.available == null ? 999999 : p.available);

// DD/MM/YYYY (the deposit API wants dates like 03/12/2026)
export const toDMY = (date) => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
