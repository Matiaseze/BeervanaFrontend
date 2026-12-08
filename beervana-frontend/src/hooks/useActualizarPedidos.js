import { useEffect } from 'react';

export default function useActualizarPedidos(actualizar) {
  useEffect(() => {
    let consultando = false;
    const consultar = async () => {
      if (document.visibilityState !== 'visible' || consultando) return;
      consultando = true;
      try {
        await actualizar();
      } finally {
        consultando = false;
      }
    };

    const intervalo = window.setInterval(consultar, 5000);
    window.addEventListener('focus', consultar);
    document.addEventListener('visibilitychange', consultar);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', consultar);
      document.removeEventListener('visibilitychange', consultar);
    };
  }, [actualizar]);
}
