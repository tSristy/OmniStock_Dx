// The ONE place screens talk to the backend.  Contract: docs/API.md
import { USE_MOCK } from './config';
import { request as r } from './http';
import mock from './mock';

// The backend sends strings ("0", "true"). Screens get real types:
//   unit_price -> number
//   in_stock   -> boolean
//   available  -> number of units, or null when the backend only says in/out of stock
const toNum = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
export const normalizeProduct = (p) => {
  const flag = typeof p.available === 'boolean' ? p.available : String(p.available).toLowerCase() === 'true' ? true : String(p.available).toLowerCase() === 'false' ? false : null;
  const qty = flag === null ? toNum(p.available) : null;
  return {
    ...p,
    unit_price: toNum(p.unit_price) || 0,
    available: qty,
    in_stock: flag !== null ? flag : qty > 0,
  };
};

const real = {
  // auth
  getCompanies: () => r('GET', '/companyList'),
  login: ({ username, password, company_code }) => r('POST', '/login', { body: { username, password, company_code } }),
  logout: () => r('POST', '/logout'),

  // home
  getDashboard: () => r('GET', '/dashboard'),
  getIncentive: () => r('GET', '/incentive'),

  // inventory + orders
  getProducts: async (params) => ((await r('GET', '/productList', { query: params })) || []).map(normalizeProduct),
  getOrders: (params) => r('GET', '/orderList', { query: params }), // { days, status }
  createOrder: (order) => r('POST', '/createOrder', { body: order }), // { items:[{product_id,qty,unit_price}], note }

  // finance
  getLedger: () => r('GET', '/ledgerList'),
  getBanks: () => r('GET', '/bankList'),
  getDeposits: () => r('GET', '/depositList'),
  createDeposit: (d) => {
    const f = new FormData();
    f.append('voucher_no', d.voucher_no);
    f.append('date', d.date);
    f.append('bank_id', d.bank_id);
    f.append('amount', String(d.amount));
    if (d.attachment) f.append('attachment', { uri: d.attachment.uri, name: d.attachment.name, type: d.attachment.mimeType || 'application/octet-stream' });
    return r('POST', '/createDeposit', { form: f });
  },

  // profile
  getProfile: () => r('GET', '/profile'),
  updateProfile: (p) => r('POST', '/updateProfile', { body: p }),
};

const api = USE_MOCK ? mock : real;
export default api;
