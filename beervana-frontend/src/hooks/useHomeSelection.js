import { useEffect, useState } from 'react';
import { obtenerHome } from '../services/home';
import { disponible } from '../utils/catalogo';

// Home y carrito comparten la misma consulta y reglas de vigencia.
export default function useHomeSelection() {
  const [data, setData] = useState({ destacados: [], ofertas: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    let alive = true;
    let request = 0;
    const controller = new AbortController();
    const load = async () => {
      const current = ++request;
      try {
        const response = await obtenerHome({signal:controller.signal});
        if (!Array.isArray(response.data.destacados) || !Array.isArray(response.data.ofertas)) throw new Error('Formato inesperado');
        if (!alive || current !== request) return;
        setData(response.data); setError(false); setClock(Date.now());
      } catch {
        if (alive && current === request) setError(true);
      } finally { if (alive && current === request) setLoading(false); }
    };
    load();
    let retorno;
    const refresh = () => {
      clearTimeout(retorno);
      if (document.visibilityState === 'visible') retorno = setTimeout(load, 100);
    };
    const interval = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      alive = false; clearTimeout(retorno); controller.abort(); clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [reload]);
  useEffect(() => {
    const next = data.ofertas.map(p => new Date(p.oferta_hasta).getTime()).filter(t => t > clock).sort((a,b) => a-b)[0];
    if (!next) return;
    const timer = setTimeout(() => setClock(Date.now()), Math.min(Math.max(0,next-Date.now()+50),2147483647));
    return () => clearTimeout(timer);
  }, [data.ofertas,clock]);
  const offers = data.ofertas.filter(p => p.oferta_activa && disponible(p) > 0 && new Date(p.oferta_hasta).getTime() > clock);
  return {data,offers,loading,error,retry:() => setReload(n => n+1)};
}
