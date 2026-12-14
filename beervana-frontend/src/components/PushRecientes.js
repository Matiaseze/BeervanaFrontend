import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export default function PushRecientes() {
  const [lista, setLista] = useState([]);
  useEffect(() => {
    let activa = true;
    async function leer() {
      if (!window.caches) return;
      try {
        const cache = await window.caches.open('bv-comerciales-v1');
        const refs = await cache.keys();
        const avisos = await Promise.all(refs.map(async ref => {
          const r = await cache.match(ref);
          return r && r.json();
        }));
        if (activa) setLista(avisos.filter(a => a && a.hasta > Date.now() &&
          /^\/productos(?:\/|\?promocion=)[0-9]+$/.test(a.ruta)).sort((a,b) => b.fecha - a.fecha));
      } catch { /* El catálogo también funciona sin almacenamiento local. */ }
    }
    leer();
    navigator.serviceWorker?.addEventListener?.('message', leer);
    window.addEventListener('focus', leer);
    const timer = setInterval(() => setLista(l => l.some(a => a.hasta <= Date.now()) ? l.filter(a => a.hasta > Date.now()) : l), 30000);
    return () => {
      activa = false;
      clearInterval(timer);
      navigator.serviceWorker?.removeEventListener?.('message', leer);
      window.removeEventListener('focus', leer);
    };
  }, []);
  if (!lista.length) return null;
  return <details className="bv-recientes">
    <summary>Avisos recientes · Últimas 24 h</summary>
    {lista.map(a => <Link key={a.ruta} to={a.ruta} onClick={e => { e.currentTarget.closest('details').open = false; }}>
      {a.titulo} →</Link>)}
  </details>;
}
