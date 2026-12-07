// The ONE place screens talk to the backend.
import { USE_MOCK } from './config';
import { request as r } from './http';
import mock from './mock';
import { toYMD } from '../theme';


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

const ymdLocal = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso || '').slice(0, 10) : toYMD(d);
};
const depositStatus = (s) => (/open|draft|pending|new/i.test(s || '') ? 'pending' : /cancel|reject|void/i.test(s || '') ? 'cancelled' : 'approved');
export const normalizeDeposit = (d) => ({
  id: String(d.id),
  voucher_no: d.voucherNo ?? d.voucher_no ?? '',
  narration: d.narration || '',
  date: ymdLocal(d.depositDate ?? d.voucherDate ?? d.date),
  bank_id: d.debitHead ?? d.bank_id,
  bank_name: d.debitHeadName ?? d.bank_name ?? '',
  amount: Number(d.totalAmount ?? d.amount) || 0,
  status: d.status || depositStatus(d.txnStatus),
  txn_status: d.txnStatus,
  attachment_url: d.fileName ?? d.attachment_url ?? null,
});

const ledgerType = (t) => (/sales|revenue/i.test(t || '') ? 'Sales' : /bank/i.test(t || '') ? 'Bank' : /cash/i.test(t || '') ? 'Cash' : 'Adjustment');
export const normalizeLedger = (d = {}) => ({
  opening: Number(d.openingBalance) || 0,
  total_debit: Number(d.totalDebit) || 0,
  total_credit: Number(d.totalCredit) || 0,
  closing: Number(d.closingBalance) || 0,
  transactions: (d.transactions || []).map((t, i) => ({
    id: `${t.voucherNo}-${i}`,
    date: ymdLocal(t.voucherDate),
    voucher: t.voucherNo || '',
    particular: (t.ledgerText || '').trim(),
    narration: t.remarks || '',
    debit: Number(t.debitAmount) || 0,
    credit: Number(t.creditAmount) || 0,
    balance: Number(t.runningBalance) || 0,
    type: ledgerType(t.ledgerText),
  })),
});

const real = {
  // auth
  getCompanies: () => r('GET', '/companyList'),
  login: ({ username, password, company_code }) => r('POST', '/login', { body: { username, password, company_code } }),
  logout: () => r('POST', '/logout'),

  // home
  getDashboard: (customerCode) => r('GET', '/customerDashBoard', { query: { customerCode } }),
  getIncentive: () => r('GET', '/incentive'),

  // inventory + orders
  getProducts: async (params) => ((await r('GET', '/productList', { query: params })) || []).map(normalizeProduct),
  getOrders: (params) => r('GET', '/orderList', { query: params }), 
  createOrder: (order) => r('POST', '/createOrder', { body: order }), 

  // finance
  getLedger: (customerCode) => {
    if (!customerCode) return Promise.reject(new Error('Your customer code is missing. Please sign in again.'));
    return r('GET', '/customerLedger', { query: { customerCode } }).then(normalizeLedger);
  },
  getBanks: () => r('GET', '/bankList'),
  getDeposits: async () => ((await r('GET', '/depositList')) || []).map(normalizeDeposit),
  createDeposit: (d) => {
    const f = new FormData();
    const text = { depositDate: d.depositDate, narration: d.narration, debitHead: d.debitHead, totalAmount: d.totalAmount, businessUnit: d.businessUnit ?? '', customerCode: d.customerCode };
    for (const [k, v] of Object.entries(text)) {
      if (v === undefined || v === null || typeof v === 'object') throw new Error(`Deposit field "${k}" is missing or invalid.`);
      f.append(k, String(v));
    }
    const a = d.image;
    if (a) {
      if (!a.uri) throw new Error('The attachment could not be read. Please pick it again.');
      f.append('image', { uri: a.uri, name: a.name || 'attachment', type: a.mimeType || 'application/octet-stream' });
    }
    return r('POST', '/createDeposit', { form: f });
  },

  // profile
  getProfile: () => r('GET', '/profile'),
  updateProfile: (p) => r('POST', '/updateProfile', { body: p }),
};

const api = USE_MOCK ? mock : real;
export default api;