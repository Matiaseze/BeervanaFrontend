import { useEffect } from 'react';
import api from '../services/api';

export default function useAvisoVisto(tipo, referencia) {
  useEffect(() => {
    if (!referencia) return;
    let enviado = false;
    const registrar = async () => {
      if (document.hidden || enviado) return;
      enviado = true;
      try {
        const datos = tipo === 'pedidos' ? { tipo, codigo: referencia } : { tipo, factura_id: referencia };
        await api.patch('/avisos-de-pago/visto', datos, { timeout: 8000 });
        window.dispatchEvent(new Event('bv-avisos-leidos'));
      } catch (error) {
        enviado = false;
        console.warn('No se pudo registrar la lectura del aviso', error.response?.status);
      }
    };
    registrar();
    document.addEventListener('visibilitychange', registrar);
    window.addEventListener('online', registrar);
    return () => {
      document.removeEventListener('visibilitychange', registrar);
      window.removeEventListener('online', registrar);
    };
  }, [tipo, referencia]);
}
