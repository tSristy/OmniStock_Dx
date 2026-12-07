import { API_URL } from './config';

let token = null;
let onUnauthorized = null;
const TIMEOUT_MS = 20000;

export const setToken = (t) => { token = t; };
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

// Multipart uploads go through XMLHttpRequest on purpose. Expo replaces the global `fetch` with its own,
// which cannot send React Native's { uri, name, type } file parts ("Unsupported FormDataPart
// implementation"). XHR sends them natively. Returns the same shape the code below expects.
const sendForm = (method, url, headers, form, timeout) =>
  new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open(method, url);
    // No Content-Type here: React Native adds it, with the multipart boundary.
    Object.entries(headers).forEach(([k, v]) => x.setRequestHeader(k, v));
    x.timeout = timeout;
    x.onload = () => {
      let parsed = null;
      try { parsed = JSON.parse(x.responseText); } catch (e) { /* empty body */ }
      resolve({ ok: x.status >= 200 && x.status < 300, status: x.status, json: async () => parsed });
    };
    x.onerror = () => reject(new TypeError('Network request failed'));
    x.ontimeout = () => { const e = new Error('Timed out'); e.name = 'AbortError'; reject(e); };
    x.send(form);
  });

// Every request: JSON in/out, Bearer token, timeout, readable errors.
export async function request(method, path, { query, body, form } = {}) {
  let url = API_URL.replace(/\/$/, '') + path;
  if (query) {
    const q = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    if (q) url += '?' + q;
  }

  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `${token}`;
  let payload;
  if (form) payload = form; // multipart: let fetch set the boundary
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res;
  try {
    res = form
      ? await sendForm(method, url, headers, form, TIMEOUT_MS)
      : await fetch(url, { method, headers, body: payload, signal: ctrl.signal });
  } catch (e) {
    // console.log('Request failed', method, url, e);
    if (e.name === 'AbortError') throw new Error('Request timed out. Please try again.');
    // Only a real network failure gets the "check your connection" text; anything else shows its own message.
    const network = e instanceof TypeError || /network request failed/i.test(e.message || '');
    throw new Error(network ? 'Cannot reach the server. Check your connection.' : `Request error: ${e.message || e}`);
  } finally {
    clearTimeout(timer);
  }

  let json = null;
  try { json = await res.json(); } catch (e) { /* empty body */ }

  // Expired/invalid token while logged in -> send the user back to login
  if (res.status === 401 && token && onUnauthorized) onUnauthorized();

  // Backend envelope: { "result": "SUCCESS", "data": ... }.
  // Anything other than SUCCESS (or a non-2xx status) is an error; screens only ever see `data`.
  const ok = res.ok && (!json || json.result === undefined || String(json.result).toUpperCase() === 'SUCCESS');
  if (!ok) {
    const msg = json && (json.message || json.msg || json.error || (typeof json.data === 'string' ? json.data : null));
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return json && json.result !== undefined ? json.data : json;
}