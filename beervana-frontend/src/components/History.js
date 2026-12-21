import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { historyData, remember, useConsent, allowed } from '../utils/consent';
export default function History({ products, search, choose }) {
  const consent = useConsent();
  const [state, set] = useState(historyData);
  useEffect(() => {
    const reload = () => set(historyData());
    reload();
    window.addEventListener('storage', reload);
    window.addEventListener('bv-history-refresh', reload);
    return () => {
      window.removeEventListener('storage', reload);
      window.removeEventListener('bv-history-refresh', reload);
    };
  }, [consent]);
  useEffect(() => {
    const q = search.trim();
    if (
      !consent?.experience ||
      q.length < 2 ||
      q.length > 64 ||
      /[@<>]|\d{6}/.test(q)
    )
      return;
    const timer = setTimeout(() => {
      remember('queries', q);
      set(historyData());
    }, 1000);
    return () => clearTimeout(timer);
  }, [search, consent]);
  if (!allowed('experience')) return null;
  const clear = (key) => {
    remember(key, null);
    set(historyData());
  };
  const recent = state.products
    .map((item) => products.find((p) => String(p.id) === item.value))
    .filter(Boolean);
  return (
    <>
      {!!state.queries.length && (
        <div className="bv-history">
          <strong>Búsquedas recientes</strong>
          {state.queries.map((i) => (
            <button key={i.value} onClick={() => choose(i.value)}>
              {i.value}
            </button>
          ))}
          <button onClick={() => clear('queries')}>Borrar búsquedas</button>
        </div>
      )}
      {!!recent.length && (
        <div className="bv-history">
          <strong>Volvé a ver</strong>
          {recent.map((p) => (
            <Link key={p.id} to={'/productos/' + p.id}>
              {p.nombre}
            </Link>
          ))}
          <button onClick={() => clear('products')}>Borrar vistos</button>
        </div>
      )}
    </>
  );
}
