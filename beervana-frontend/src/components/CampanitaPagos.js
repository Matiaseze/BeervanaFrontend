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
  const [vista, setVista] = useState('todas');
  const [leyendo, setLeyendo] = useState(null);
  const [falloLectura, setFalloLectura] = useState(false);
  const pendientes = vista === 'pendientes';

  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [editarPush, setEditarPush] = useState(false);
  const [invitacion, setInvitacion] = useState(false);
  const [configurar, setConfigurar] = useState(false);
  const dialogo = useRef(null);
  const consulta = useRef(null);

  const suscripto = !!(datos?.comerciales?.cervezas || datos?.comerciales?.promociones);
  const novedades = suscripto && vista === 'novedades';
  const sinVer = (datos?.novedades || []).filter(a => !a.vista && a.hasta > datos.ahora).map(a => a.clave);
  const loteVistas = abierto && novedades && !editarPush && datos.panel && !error ? sinVer.slice(0, 100).join(',') : '';
  const [falloVista, setFalloVista] = useState(false);
  useEffect(() => {
    if (!loteVistas) return;
    const claves = loteVistas.split(',');
    let vigente = true;
    api.patch('/avisos-de-pago/novedades', { accion: 'ver', claves }, { timeout: 8000 })
      .then(() => {
        if (!vigente) return;
        setFalloVista(false);
        setDatos(d => ({ ...d, novedades: d.novedades.map(a => claves.includes(a.clave) ? { ...a, vista: true } : a) }));
      }).catch(() => { if (vigente) setFalloVista(true); });
    return () => { vigente = false; };
  }, [loteVistas]);
  const punto = suscripto && sinVer.length > 0 && <span className="bv-punto-nuevo" role="img" aria-label="Novedades sin ver" />;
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
        params: { panel: panel.current?.open ? 1 : 0, catalogo: !document.hidden && document.hasFocus() ? 1 : 0 },
        signal: solicitud.signal,
        timeout: 8000,
      });
      if (!solicitud.signal.aborted) {
        setDatos({ ...data, recibido: Date.now() });
        if (!data.comerciales?.cervezas && !data.comerciales?.promociones) {
          setVista(v => v === 'novedades' ? 'todas' : v);
        }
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
    window.addEventListener('bv-push-cambio', refrescarLecturas);
    const intervalo = window.setInterval(actualizar, 10000);
    window.addEventListener('focus', actualizar);
    document.addEventListener('visibilitychange', actualizar);

    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('bv-avisos-leidos', refrescarLecturas);
      window.removeEventListener('bv-push-cambio', refrescarLecturas);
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


  // Vencimiento local entre dos consultas. No inicia otra petición.
  useEffect(() => {
    if (!datos?.novedades?.length || !datos.recibido) return;
    const proxima = datos.novedades.reduce((min, a) => Math.min(min, a.hasta), Infinity);
    const demora = datos.recibido + (proxima - datos.ahora) * 1000 - Date.now();
    if (!Number.isFinite(demora) || demora > 2147483647) return;
    const reloj = setTimeout(() => {
      setDatos(d => d !== datos ? d : { ...d, novedades: d.novedades.filter(a => a.hasta > proxima) });
    }, Math.max(0, demora));
    return () => clearTimeout(reloj);
  }, [datos]);

  async function marcar(aviso) {
    if (leyendo) return;
    setLeyendo(aviso.tipo + aviso.id);
    setFalloLectura(false);
    try {
      await api.patch('/avisos-de-pago/' + aviso.id + '/leer', { tipo: aviso.tipo }, { timeout: 8000 });
      setDatos(d => {
        const coincide = a => a.id === aviso.id && a.tipo === aviso.tipo && !a.leido_en;
        if (!d?.avisos.some(coincide)) return d;
        return { ...d, sin_leer: Math.max(0, d.sin_leer - 1),
          avisos: d.avisos.map(a => coincide(a) ? { ...a, leido_en: new Date().toISOString() } : a) };
      });
      await refrescar();
    } catch {
      setFalloLectura(true);
    } finally { setLeyendo(null); }
  }

  return (
    <>
    <AvisoTienda datos={datos} pausa={invitacion || abierto} />
    <details className="bv-avisos" ref={panel} onToggle={event => {
      setAbierto(event.currentTarget.open);
      if (event.currentTarget.open) refrescar();
      else { setEditarPush(false); setVista('todas'); setFalloLectura(false); }
    }}>
      <summary className="btn btn-outline-light bv-avisos-boton">
        <span className="bv-icono-avisos"><Bell size={18} aria-hidden="true" />{punto}</span>
        <span className="bv-accion-texto">Avisos</span>
        {datos?.sin_leer > 0 && (
          <span className="bv-pending-count" aria-label={`${datos.sin_leer} sin leer`}>
            {datos.sin_leer}
          </span>
        )}
      </summary>
      {abierto && <section className="bv-avisos-panel" aria-label="Notificaciones">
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
          <button type="button" aria-pressed={!pendientes && !novedades} onClick={() => setVista('todas')}>Todas</button>
          <button type="button" aria-pressed={pendientes} onClick={() => setVista('pendientes')}>Sin leer ({datos?.sin_leer ?? 0})</button>
          {suscripto && <button type="button" aria-pressed={novedades} onClick={() => setVista('novedades')}>Novedades{punto}</button>}
        </div>
        {falloVista && novedades && <p role="status">No se pudo actualizar la lectura de novedades.</p>}
        {error && <p role="status">{error}</p>}
        {!datos && !error && <p role="status">Cargando avisos…</p>}
        {novedades ? (
          error ? null : !datos.panel ? <p role="status">Cargando novedades…</p> :
          !datos.novedades.length ? <p>No hay novedades vigentes.</p> :
          <ul>{datos.novedades.map(a => {
            const promo = a.tipo === 'promociones';
            return <li key={a.clave} className="bv-aviso-card bv-novedad">
              <strong>{promo ? 'Promoción vigente' : 'Nueva cerveza'}</strong>
              <p>{a.texto}</p>
              {promo && <small>Hasta el {new Date(a.hasta * 1000).toLocaleString('es-AR', {
                timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short'
              })}</small>}
              <div className="bv-aviso-acciones">
                <Link className="bv-aviso-accion bv-aviso-factura"
                  to={promo ? '/productos?promocion=' + a.id : '/productos/' + a.id}
                  onClick={() => { panel.current.open = false; alAbrirFactura?.(); }}>
                  {promo ? 'Ver promoción' : 'Ver cerveza'}
                </Link>
              </div>
            </li>;
          })}</ul>
        ) : <>
        {falloLectura && <p role="alert">No pudimos marcar el aviso como leído. Volvé a intentarlo.</p>}
        {datos && (pendientes ? !datos.sin_leer : !datos.avisos?.length) && <p>No tenés avisos {pendientes ? 'pendientes' : 'por ahora'}.</p>}
        <ul>
          {datos?.avisos?.filter(aviso => !pendientes || !aviso.leido_en).map(aviso => (
            <li key={`${aviso.tipo}-${aviso.id}`} className={aviso.leido_en ? 'bv-aviso-card bv-aviso-card-leido' : 'bv-aviso-card'}>
              {!aviso.leido_en && <button type="button" className="bv-marcar" aria-label="Marcar como leído"
                title="Marcar como leído" disabled={!!leyendo} onClick={() => marcar(aviso)}><X size={18} /></button>}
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
        </>}
      </section>}
    </details>
    {invitacion && createPortal(
      <dialog ref={dialogo} className="bv-dialogo-avisos" aria-labelledby="bv-invitacion-titulo" onClose={cerrarInvitacion}>
        <h2 id="bv-invitacion-titulo"><Bell size={22} aria-hidden="true" /> ¿Querés recibir novedades?</h2>
        <p>Elegí los avisos que querés recibir dentro y fuera de Beervana. Guardá cada canal por separado.</p>
        {configurar ? (
          <Suspense fallback={<p role="status">Cargando preferencias…</p>}>
            <PreferenciasPush internas={datos?.preferencias} refrescar={refrescar} />
          </Suspense>
        ) : <button type="button" className="bv-avisos-primario" onClick={() => setConfigurar(true)}>Configurar avisos</button>}
        <button type="button" className="bv-avisos-secundario" onClick={cerrarInvitacion}>{configurar ? 'Listo' : 'Ahora no'}</button>
      </dialog>, document.body
    )}
    </>
  );
}
