import { Bell, Tag, FileText, ShoppingBag } from 'react-feather';
import { useEffect, useState } from 'react';
import api from '../services/api';

function bytesClave(clave) {
  const base64 = clave.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(clave.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), c => c.charCodeAt(0));
}

function Campana({ inicial, refrescar }) {
  const [prefs, setPrefs] = useState(inicial);
  const [guardadas, setGuardadas] = useState(inicial);
  const cambios = Object.keys(prefs).some(k => prefs[k] !== guardadas[k]);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');
  function cambiar(campo) {
    setMensaje('');
    setPrefs(p => ({ ...p, [campo]: !p[campo] }));
  }
  async function guardar(e) {
    e.preventDefault();
    if (!cambios || ocupado) return;
    setOcupado(true);
    try {
      await api.put('/avisos-de-pago/preferencias', prefs, { timeout: 10000 });
      setGuardadas(prefs);
      await refrescar();
      setMensaje('Preferencias de la campanita guardadas.');
    } catch {
      setMensaje('No se pudo confirmar el cambio. Volvé a intentarlo.');
    } finally { setOcupado(false); }
  }
  return <form className="bv-push" onSubmit={guardar}>
    <fieldset disabled={ocupado}>
      <legend>Dentro de Beervana</legend>
      <small>Los pedidos y pagos quedan en la campanita. Los pagos nuevos también se muestran en pantalla.</small>
      <label><ShoppingBag size={19} />Pedidos realizados<input type="checkbox" checked={prefs.pedidos} onChange={() => cambiar('pedidos')} /></label>
      <label><FileText size={19} />Pagos y facturas<input type="checkbox" checked={prefs.pagos} onChange={() => cambiar('pagos')} /></label>
      <small className="mt-3">Elegí qué novedades querés ver. Si también activás push, priorizamos el aviso dentro de la tienda mientras navegás. Las novedades quedan en la campanita.</small>
      <label><Bell size={19} />Nuevas cervezas en la tienda<input type="checkbox" checked={!!prefs.toast_cervezas} onChange={() => cambiar('toast_cervezas')} /></label>
      <label><Tag size={19} />Ofertas en la tienda<input type="checkbox" checked={!!prefs.toast_promociones} onChange={() => cambiar('toast_promociones')} /></label>
      <button type="submit" className="bv-avisos-primario" disabled={!cambios || ocupado}>{ocupado ? 'Guardando…' : 'Guardar dentro de Beervana'}</button>
    </fieldset>
    {mensaje && <p role="status">{mensaje}</p>}
  </form>;
}

// Un corte de red puede ocurrir después de que Laravel haya guardado el cambio.
// Consultamos el mismo dispositivo una sola vez, sin repetir la escritura.
async function activarSuscripcion(datos, avisar) {
  const sesion = localStorage.getItem('token');
  try {
    await api.put('/push/suscripcion', datos, { timeout: 10000 });
  } catch (error) {
    if (error.response || !['ECONNABORTED', 'ETIMEDOUT', 'ERR_NETWORK'].includes(error.code)) throw error;
    if (!sesion || localStorage.getItem('token') !== sesion) return false;
    avisar('Verificando si se guardaron los cambios…');
    const { data } = await api.post('/push/estado', { endpoint: datos.endpoint }, { timeout: 10000 });
    if (data?.preferencias?.cervezas !== datos.cervezas ||
        data?.preferencias?.promociones !== datos.promociones) return false;
  }
  return !!sesion && localStorage.getItem('token') === sesion;
}

function errorServidor(error) {
  const estado = error.response?.status;
  if (estado === 401) return 'Tu sesión venció. Volvé a ingresar.';
  if (estado === 422) return 'Beervana rechazó los datos de la suscripción (HTTP 422).';
  if (estado === 429) return 'Hubo demasiados intentos. Esperá un minuto antes de volver a probar.';
  if (estado) return 'Beervana respondió con un error (HTTP ' + estado + ').';
  return 'No pudimos confirmar el cambio. Revisá tu conexión y volvé a consultar las preferencias.';
}

function Comerciales({ alGuardar }) {
  const [info, setInfo] = useState(null);
  const [cervezas, setCervezas] = useState(false);
  const [promociones, setPromociones] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [intento, setIntento] = useState(0);
  const cambios = !!info && (cervezas !== info.cervezas || promociones !== info.promociones);
  const compatible = window.isSecureContext && 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator;
  useEffect(() => {
    if (!compatible) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function cargar() {
      setMensaje('');
      let fase = 'la suscripción del navegador';
      try {
        const anterior = await navigator.serviceWorker.getRegistration('/');
        const sub = anterior?.active ? await anterior.pushManager.getSubscription() : null;
        fase = 'las preferencias en Beervana';
        const { data } = await api.post('/push/estado', { endpoint: sub?.endpoint }, { signal, timeout: 10000 });
        if (signal.aborted) return;
        const guardadas = {
          cervezas: Boolean(data.preferencias?.cervezas),
          promociones: Boolean(data.preferencias?.promociones)
        };
        setInfo({ ...guardadas, registro: anterior, clave: data.clave_publica, activa: Boolean(sub && data.preferencias) });
        setCervezas(guardadas.cervezas);
        setPromociones(guardadas.promociones);
      } catch (error) {
        const detalle = error.response?.status ? ' (HTTP ' + error.response.status + ')' : '';
        if (!signal.aborted) setMensaje('No pudimos consultar ' + fase + detalle + '.');
      }
    }
    cargar();
    return () => controller.abort();
  }, [compatible, intento]);

  async function guardar(e) {
    e.preventDefault();
    if (!cambios || ocupado) return;
    setOcupado(true);
    setMensaje('');
    let fase = 'navegador';
    try {
      const activar = cervezas || promociones;
      if (activar && Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') {
        setMensaje('Para recibir avisos fuera de la tienda, habilitá las notificaciones del sitio.');
        return;
      }
      fase = 'registro';
      const registro = info.registro?.active ? info.registro : await navigator.serviceWorker.register('/beervana-push.js');
      if (!registro.active) {
        let reloj;
        try {
          await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => {
            reloj = setTimeout(() => reject(new Error('Tiempo agotado')), 10000);
          })]);
        } finally { clearTimeout(reloj); }
      }
      fase = 'navegador';
      let sub = await registro.pushManager.getSubscription();
      if (!activar) {
        if (sub) {
          fase = 'servidor';
          await api.delete('/push/suscripcion', { data: { endpoint: sub.endpoint }, timeout: 10000 });
          await sub.unsubscribe();
        }
        window.dispatchEvent(new Event('bv-push-cambio'));
        setInfo({ ...info, registro, cervezas: false, promociones: false, activa: false });
        setMensaje('Avisos comerciales desactivados.');
        return;
      }
      const clave = bytesClave(info.clave);
      if (sub && new Uint8Array(sub.options.applicationServerKey).join() !== clave.join()) {
        await sub.unsubscribe();
        sub = null;
      }
      if (!sub) sub = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
      const { endpoint, keys } = sub.toJSON();
      fase = 'servidor';
      const confirmado = await activarSuscripcion({
        endpoint, auth: keys.auth, p256dh: keys.p256dh, cervezas, promociones
      }, setMensaje);
      if (!confirmado) {
        setMensaje('No pudimos verificar la selección en tu cuenta. Revisá tus preferencias antes de reintentar.');
        return;
      }
      fase = 'interfaz';
      window.dispatchEvent(new Event('bv-push-cambio'));
      setInfo({ ...info, registro, cervezas, promociones, activa: true });
      setMensaje('Avisos de este dispositivo guardados.');
      alGuardar?.();
    } catch (error) {
      if (fase === 'interfaz') {
        setMensaje('Avisos guardados. No se pudo cerrar el panel automáticamente.');
        return;
      }
      const brave = error.name === 'AbortError' && await navigator.brave?.isBrave?.().catch(() => false);
      setMensaje(fase === 'servidor' ? errorServidor(error)
        : fase === 'registro' ? 'No se pudo preparar el servicio del navegador. Revisá /beervana-push.js y volvé a intentar.'
        : brave ? 'Brave no pudo suscribirse. En Configuración buscá «mensajería push». Si querés usar el servicio de Google, activalo, reiniciá Brave y volvé a intentar. Los avisos dentro de la tienda siguen disponibles.'
        : error.name === 'AbortError' ? 'El navegador no pudo conectarse al servicio de notificaciones. Revisá la conexión o probá otro navegador.'
        : 'No se pudo activar el servicio. Revisá los permisos del sitio.');
    } finally { setOcupado(false); }
  }
  const activar = cervezas || promociones;
  return <form className="bv-push" onSubmit={guardar}>
    <fieldset disabled={ocupado}>
      <legend>Fuera de Beervana</legend>
      <small>Cuando salís de la tienda, podés recibir notificaciones del sistema. Siguen activas al cerrar sesión.</small>
      {compatible && mensaje && !info && <button type="button" className="bv-avisos-secundario" onClick={() => setIntento(i => i + 1)}>Reintentar</button>}
      {!compatible ? <p>Este navegador no admite avisos aquí.</p> : !info ? !mensaje && <p>Consultando disponibilidad…</p> : <>
        {!info.clave && <p>El envío comercial no está disponible por ahora.</p>}
        {(info.clave || info.activa) && <>
          <label><Bell size={19} />Nuevas cervezas<input type="checkbox" checked={cervezas} onChange={e => { setCervezas(e.target.checked); setMensaje(''); }} /></label>
          <label><Tag size={19} />Promociones y descuentos<input type="checkbox" checked={promociones} onChange={e => { setPromociones(e.target.checked); setMensaje(''); }} /></label>
          <button type="submit" className="bv-avisos-primario" disabled={ocupado || !cambios || (activar ? !info.clave : !info.activa)}>
            {ocupado ? 'Guardando…' : !info.activa ? 'Activar avisos' : activar ? 'Guardar en este dispositivo' : 'Desactivar avisos comerciales'}
          </button>
          {info.activa && <small>Desmarcá ambas opciones para desactivar estos avisos.</small>}
        </>}
      </>}
    </fieldset>
    {mensaje && <p role="status">{mensaje}</p>}
  </form>;
}

export default function PreferenciasPush({ internas, refrescar, soloPush, alGuardar }) {
  return <>
    <Comerciales alGuardar={alGuardar} />
    {!soloPush && (internas ? <Campana inicial={internas} refrescar={refrescar} /> : <p>Cargando preferencias de la campanita…</p>)}
  </>;
}
