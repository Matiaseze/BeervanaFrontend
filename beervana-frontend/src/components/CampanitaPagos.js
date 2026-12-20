import {useConsent} from '../utils/consent';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Settings, ArrowLeft, X, FileText, ShoppingBag } from 'react-feather';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './CampanitaPagos.css';
import AvisoTienda from './AvisoTienda';


const PreferenciasPush = lazy(() => import('./PreferenciasPush'));

export default function CampanitaPagos({ alAbrirFactura }) {
  useEffect(() => {
    // También actualizar el worker instalado aunque el cliente no abra Preferencias.
    if (navigator.serviceWorker && window.isSecureContext) {
      navigator.serviceWorker.getRegistration('/').then(reg => {
        if (reg?.active?.scriptURL === window.location.origin + '/beervana-push.js') return reg.update();
      }).catch(() => {});
    }
  }, []);
  const [pendientes, setPendientes] = useState(false);

  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [editarPush, setEditarPush] = useState(false);
  const [invitacion, setInvitacion] = useState(false);
  const [configurar, setConfigurar] = useState(false);
  const dialogo = useRef(null);
  const consulta = useRef(null);

  const choice = useConsent();
  useEffect(() => {
    setInvitacion(Boolean(choice && !localStorage.getItem('bv-invitacion-avisos')));
  }, [choice]);

  useEffect(() => {
    if (invitacion && dialogo.current && !dialogo.current.open) dialogo.current.showModal();
  }, [invitacion]);

  function cerrarInvitacion() {
    localStorage.setItem('bv-invitacion-avisos', '1');
    setInvitacion(false);
    setConfigurar(false);
  }
  const panel = useRef(null);

  const cargar = useCallback(async () => {
    if (consulta.current) return;
    const solicitud = new AbortController();
    consulta.current = solicitud;

    try {
      const { data } = await api.get('/avisos-de-pago', {
        params: { catalogo: !document.hidden && document.hasFocus() ? 1 : 0 },
        signal: solicitud.signal,
        timeout: 8000,
      });
      if (!solicitud.signal.aborted) {
        setDatos(prev => JSON.stringify(prev) === JSON.stringify(data) ? prev : data);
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
    const refrescarLecturas = () => {
      consulta.current?.abort();
      consulta.current = null;
      cargar();
    };
    window.addEventListener('bv-avisos-leidos', refrescarLecturas);
    const intervalo = window.setInterval(actualizar, 10000);
    window.addEventListener('focus', actualizar);
    document.addEventListener('visibilitychange', actualizar);

    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('bv-avisos-leidos', refrescarLecturas);
      window.removeEventListener('focus', actualizar);
      document.removeEventListener('visibilitychange', actualizar);
      consulta.current?.abort();
      consulta.current = null;
    };
  }, [cargar]);

  const refrescar = async () => {
    consulta.current?.abort();
    consulta.current = null;
    await cargar();
  };


  return (
    <>
    <AvisoTienda datos={datos} pausa={invitacion || abierto} />
    <details className="bv-avisos" ref={panel} onToggle={event => {
      setAbierto(event.currentTarget.open);
      if (event.currentTarget.open) cargar();
      else { setEditarPush(false); setPendientes(false); }
    }}>
      <summary className="btn btn-outline-light bv-avisos-boton">
        <Bell size={18} aria-hidden="true" />
        <span className="bv-accion-texto">Avisos</span>
        {datos?.sin_leer > 0 && (
          <span className="bv-pending-count" aria-label={`${datos.sin_leer} sin leer`}>
            {datos.sin_leer}
          </span>
        )}
      </summary>
      <section className="bv-avisos-panel" aria-label="Notificaciones">
        <div className="bv-head">
          {editarPush && <button type="button" aria-label="Volver" onClick={() => setEditarPush(false)}><ArrowLeft /></button>}
          <h2>{editarPush ? 'Preferencias' : 'Notificaciones'}</h2>
          {!editarPush && <button type="button" aria-label="Preferencias" onClick={() => setEditarPush(true)}><Settings size={21} /></button>}
          <button type="button" aria-label="Cerrar notificaciones" onClick={() => { panel.current.open = false; panel.current.querySelector('summary').focus(); }}><X /></button>
        </div>
        {editarPush ? <>

          <Suspense fallback={<p role="status">Cargando preferencias…</p>}><PreferenciasPush internas={datos?.preferencias} refrescar={refrescar} /></Suspense>
        </> : <>
        <div className="bv-tabs">
          <button type="button" aria-pressed={!pendientes} onClick={() => setPendientes(false)}>Todas</button>
          <button type="button" aria-pressed={pendientes} onClick={() => setPendientes(true)}>Sin leer ({datos?.sin_leer ?? 0})</button>
        </div>
        {error && <p role="status">{error}</p>}
        {!datos && !error && <p role="status">Cargando avisos…</p>}
        {datos && (pendientes ? !datos.sin_leer : !datos.avisos?.length) && <p>No tenés avisos {pendientes ? 'pendientes' : 'por ahora'}.</p>}
        <ul>
          {datos?.avisos?.filter(aviso => !pendientes || !aviso.leido_en).map(aviso => (
            <li key={`${aviso.tipo}-${aviso.id}`} className={aviso.leido_en ? 'bv-aviso-card bv-aviso-card-leido' : 'bv-aviso-card'}>
              <strong>{aviso.tipo === 'pedidos' ? <><ShoppingBag size={19} aria-hidden="true" /> Pedido realizado</> : <><FileText size={19} aria-hidden="true" /> Pago confirmado</>}</strong>
              <p>Pedido {aviso.codigo}</p>
              <div className="bv-aviso-acciones">
                <Link className="bv-aviso-accion bv-aviso-factura" to={aviso.tipo === 'pedidos' ? `/pedidos/${encodeURIComponent(aviso.codigo)}` : `/facturas/${aviso.factura_id}`} onClick={() => {
                  panel.current.open = false;
                  alAbrirFactura();
                }}>{aviso.tipo === 'pedidos' ? 'Ver pedido' : 'Ver factura'}</Link>
              </div>
            </li>
          ))}
        </ul>
        </>}
      </section>
    </details>
    {invitacion && createPortal(
      <dialog ref={dialogo} className="bv-dialogo-avisos" aria-labelledby="bv-invitacion-titulo" onClose={cerrarInvitacion}>
        <h2 id="bv-invitacion-titulo"><Bell size={22} aria-hidden="true" /> ¿Querés recibir novedades?</h2>
        <p>Enterate de las nuevas cervezas y promociones, incluso cuando no estés navegando en Beervana.</p>
        {configurar ? (
          <Suspense fallback={<p role="status">Cargando preferencias…</p>}>
            <PreferenciasPush soloPush alGuardar={cerrarInvitacion} />
          </Suspense>
        ) : <button type="button" className="bv-avisos-primario" onClick={() => setConfigurar(true)}>Configurar avisos</button>}
        <button type="button" className="bv-avisos-secundario" onClick={cerrarInvitacion}>Ahora no</button>
      </dialog>, document.body
    )}
    </>
  );
}
