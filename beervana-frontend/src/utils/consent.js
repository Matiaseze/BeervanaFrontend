import { useSyncExternalStore } from 'react';
export const KEY = 'bv-consent-v2',
  EVENT = 'bv-consent-change';
const day = 86400000,
  historyKey = 'bv-catalog-v2',
  cache = 'bv-comerciales-v1';
export const empty = { experience: false, alerts: false, analytics: false };
function remove(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function valid(v) {
  return (
    v?.version === 2 &&
    Object.keys(empty).every((k) => typeof v[k] === 'boolean') &&
    Number.isFinite(v.until) &&
    v.until > Date.now() &&
    v.until <= Date.now() + 180 * day
  );
}
let current = null;
export const getConsent = () => current;
function subscribe(cb) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}
export const useConsent = () => useSyncExternalStore(subscribe, getConsent);
export const allowed = (k) => valid(current) && current[k] === true;
let sync = Promise.resolve();
function cleanup() {
  remove('bv-consent-v1');
  remove('bv-catalog-order');
  if (!allowed('experience')) remove(historyKey);
  else {
    const h = read(historyKey);
    if (h) store(clean(h));
  }
  if (!allowed('alerts')) {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('bv-vistos-'))
        .forEach(remove);
    } catch {}
  }
  if (window.caches)
    sync = sync
      .then(async () => {
        if (!allowed('alerts')) {
          await window.caches.delete('bv-permiso');
          await window.caches.delete(cache);
          return;
        }
        const c = await window.caches.open('bv-permiso');
        if (allowed('alerts'))
          await c.put('/__bv_permiso', new Response(String(current.until)));
        if (await window.caches.has(cache)) {
          const recent = await window.caches.open(cache);
          for (const key of await recent.keys()) {
            const data = await recent.match(key);
            if (data && !((await data.json()).hasta > Date.now()))
              await recent.delete(key);
          }
        }
      })
      .catch(() => {});
}
function refresh() {
  const v = read(KEY);
  current = valid(v) ? v : null;
  if (!current) remove(KEY);
  cleanup();
  window.dispatchEvent(new Event(EVENT));
}
export function saveConsent(values) {
  const v = { ...empty, ...values, version: 2, until: Date.now() + 180 * day };
  let ok = true;
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    remove(KEY);
    ok = false;
  }
  current = ok ? v : { ...v, ...empty };
  cleanup();
  window.dispatchEvent(new Event(EVENT));
  return ok;
}
function clean(h) {
  const recent = (name) =>
    Array.isArray(h?.[name])
      ? h[name].filter(
          (i) => i?.until > Date.now() && typeof i.value === 'string',
        )
      : [];
  return {
    filters: h?.filters?.until > Date.now() ? h.filters : null,
    queries: recent('queries').slice(0, 10),
    products: recent('products').slice(0, 15),
  };
}
export function historyData() {
  return clean(allowed('experience') ? read(historyKey) : null);
}
function store(h) {
  if (!allowed('experience')) return;
  try {
    if (!h.filters && !h.queries.length && !h.products.length)
      remove(historyKey);
    else localStorage.setItem(historyKey, JSON.stringify(h));
  } catch {}
}
export function remember(name, value) {
  if (!allowed('experience')) return;
  const h = historyData(),
    entry = { value, until: Date.now() + 30 * day };
  if (name === 'filters') h.filters = value ? entry : null;
  else
    h[name] = value ? [entry, ...h[name].filter((x) => x.value !== value)] : [];
  store(clean(h));
}
refresh();
window.addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) refresh();
});
window.addEventListener('pageshow', refresh);
window.setInterval(() => {
  if (current && !valid(current)) refresh();
  else if (current) {
    cleanup();
    window.dispatchEvent(new Event('bv-history-refresh'));
  }
}, 60000);
