import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell } from 'react-feather';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './CampanitaPagos.css';

export default function CampanitaPagos({ alAbrirFactura }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [leyendo, setLeyendo] = useState(null);
  const consulta = useRef(null);
  const panel = useRef(null);

  const cargar = useCallback(async () => {
    if (consulta.current) return;
    const solicitud = new AbortController();
    consulta.current = solicitud;

    try {
      const { data } = await api.get('/avisos-de-pago', {
        signal: solicitud.signal,
        timeout: 8000,
      });
      if (!solicitud.signal.aborted) {
        setDatos(data);
        setError('');
      }
    } catch {
      if (!solicitud.signal.aborted) setError('No pudimos actualizar tus avisos.');
    } finally {
      if (consulta.current === solicitud) consulta.current = null;
    }
  }, []);

  useEffect(() => {
    cargar();
    const actualizar = () => {
      if (!document.hidden) cargar();
    };
    const intervalo = window.setInterval(actualizar, 10000);
    document.addEventListener('visibilitychange', actualizar);

    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', actualizar);
      consulta.current?.abort();
    };
  }, [cargar]);

  const marcarLeido = async id => {
    setLeyendo(id);
    try {
      await api.patch(`/avisos-de-pago/${id}/leer`, null, { timeout: 8000 });
      consulta.current?.abort();
      consulta.current = null;
      await cargar();
    } catch {
      setError('No pudimos marcar el aviso como leído.');
    } finally {
      setLeyendo(null);
    }
  };

  return (
    <details className="bv-avisos" ref={panel} onToggle={event => {
      if (event.currentTarget.open) cargar();
    }}>
      <summary className="btn btn-outline-light bv-avisos-boton">
        <Bell size={18} aria-hidden="true" />
        <span className="visually-hidden">Notificaciones</span>
        {datos?.sin_leer > 0 && (
          <span className="bv-pending-count" aria-label={`${datos.sin_leer} sin leer`}>
            {datos.sin_leer}
          </span>
        )}
      </summary>
      <section className="bv-avisos-panel" aria-label="Notificaciones">
        <h2>Notificaciones</h2>
        {error && <p role="status">{error}</p>}
        {!datos && !error && <p role="status">Cargando avisos…</p>}
        {/* `datos?.avisos` y no `datos?.avisos.length`: si la respuesta
            llega sin la lista, el optional chaining corta en `datos` y el
            `.length` siguiente rompía el render de toda la pantalla, no
            solo el de la campanita. */}
        {datos?.avisos?.length === 0 && <p>No tenés notificaciones.</p>}
        <ul>
          {datos?.avisos?.map(aviso => (
            <li key={aviso.id} className={aviso.leido_en ? 'bv-aviso-card bv-aviso-card-leido' : 'bv-aviso-card'}>
              <strong>Pago confirmado</strong>
              <p>Pedido {aviso.codigo}</p>
              <div className="bv-aviso-acciones">
                <Link className="bv-aviso-accion bv-aviso-factura" to={`/facturas/${aviso.factura_id}`} onClick={() => {
                  panel.current.open = false;
                  alAbrirFactura();
                }}>Ver factura</Link>
                {!aviso.leido_en && (
                  <button type="button" className="bv-aviso-accion bv-aviso-leer" disabled={leyendo !== null} onClick={() => marcarLeido(aviso.id)}>
                    Marcar como leído
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </details>
  );
}
