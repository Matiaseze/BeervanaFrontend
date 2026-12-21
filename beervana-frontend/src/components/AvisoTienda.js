import {allowed} from '../utils/consent';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle, Tag, ShoppingBag, X } from 'react-feather';
import api from '../services/api';
import './AvisoTienda.css';

const memoria = new Set();
function reclamar(clave) {
  if (memoria.has(clave)) return false;
  if (!allowed('alerts')) { memoria.add(clave); return true; }
  try {
    const llave = clave.split('|')[0];
    const vistos = JSON.parse(localStorage.getItem(llave) || '[]');
    if (vistos.includes(clave)) return false;
    localStorage.setItem(llave, JSON.stringify([...vistos.slice(-199), clave]));
  } catch { /* Si el almacenamiento está restringido, usar la pestaña. */ }
  memoria.add(clave);
  return true;
}

export default function AvisoTienda({ datos, pausa }) {
  const { pathname, search } = useLocation();
  const [activo, setActivo] = useState(null);
  const [visible, setVisible] = useState(!document.hidden && document.hasFocus());
  const [canal, setCanal] = useState(null);
  const [revision, setRevision] = useState(0);
  const [saliendo, setSaliendo] = useState(null);
  const interrumpido = useRef(null);
  const claves = (datos?.novedades || []).map(a =>
    (a.tipo === 'cervezas' ? 'cerveza:' : 'promocion:') + a.id).join(',');
  const lote = datos?.cuenta + '|' + claves + '|' + revision;

  useEffect(() => {
    const enfocar = () => setVisible(!document.hidden && document.hasFocus());
    const revisar = () => setRevision(n => n + 1);
    document.addEventListener('visibilitychange', enfocar);
    window.addEventListener('focus', enfocar);
    window.addEventListener('blur', enfocar);
    window.addEventListener('bv-push-cambio', revisar);
    return () => {
      document.removeEventListener('visibilitychange', enfocar);
      window.removeEventListener('focus', enfocar);
      window.removeEventListener('blur', enfocar);
      window.removeEventListener('bv-push-cambio', revisar);
    };
  }, []);

  useEffect(() => {
    if (!visible || !claves) return;
    const controller = new AbortController();
    const { signal } = controller;
    let retry;
    async function elegir() {
      try {
        // Un permiso denegado no debe bloquear los avisos dentro de la tienda.
        const reg = window.Notification?.permission === 'granted'
          ? await navigator.serviceWorker?.getRegistration('/') : null;
        const sub = await reg?.pushManager.getSubscription();
        if (signal.aborted || document.hidden || !document.hasFocus()) return;
        let externas = [];
        if (sub && window.Notification?.permission === 'granted') {
          const r = await api.post('/push/estado', {
            endpoint: sub.endpoint, en_tienda: claves.split(',')
          }, { signal, timeout: 8000 });
          if (!Array.isArray(r.data.externas)) return;
          externas = r.data.externas;
        }
        if (!signal.aborted) setCanal({ lote, externas });
      } catch {
        if (!signal.aborted) retry = window.setTimeout(elegir, 10000);
      }
    }
    elegir();
    return () => { controller.abort(); window.clearTimeout(retry); };
  }, [visible, lote, claves]);

  useEffect(() => {
    if (!datos?.cuenta || !visible || pausa) return;
    const pendientes = (datos.avisos || []).filter(a => a.tipo === 'pagos' && !a.leido_en && a.reciente);
    const lista = pendientes.map(a => ({
      tipo: 'pagos', id: a.id, titulo: 'Pago acreditado', texto: 'Pedido ' + a.codigo + ' · Tu factura ya está disponible.',
      ruta: '/facturas/' + a.factura_id, accion: 'Ver factura'
    }));
    if (canal?.lote === lote) {
      for (const a of datos.novedades || []) {
        const clave = (a.tipo === 'cervezas' ? 'cerveza:' : 'promocion:') + a.id;
        if (canal.externas.includes(clave) || !datos.preferencias['toast_' + a.tipo] || a.hasta <= datos.ahora) continue;
        const promo = a.tipo === 'promociones';
        if (!promo && pathname === '/productos/' + a.id) continue;
        if (promo && new URLSearchParams(search).get('promocion') === String(a.id)) continue;
        lista.push({ ...a, titulo: promo ? 'Nueva promoción' : 'Nueva cerveza',
          ruta: promo ? '/productos?promocion=' + a.id : '/productos/' + a.id,
          accion: promo ? 'Ver oferta' : 'Ver cerveza' });
      }
    }
    if (activo && activo.tipo !== 'pagos' && claves && canal?.lote !== lote && !pendientes.length) return;
    if (activo && !lista.some(a => a.tipo === activo.tipo && a.id === activo.id)) {
      setActivo(null);
      return;
    }
    if (activo?.tipo === 'pagos') return;
    for (const a of lista) {
      if (activo && a.tipo !== 'pagos') break;
      if (a.tipo !== 'pagos' && interrumpido.current?.tipo === a.tipo && interrumpido.current.id === a.id) {
        interrumpido.current = null;
        setActivo(a);
        break;
      }
      if (reclamar('bv-vistos-' + datos.cuenta + '|' + a.tipo + '-' + a.id)) {
        if (activo && saliendo !== activo) interrumpido.current = activo;
        setActivo(a);
        break;
      }
    }
  }, [datos, visible, pausa, canal, lote, claves, activo, pathname, search, saliendo]);

  if (!activo) return null;
  const Icono = activo.tipo === 'pagos' ? CheckCircle : activo.tipo === 'promociones' ? Tag : ShoppingBag;
  const cerrar = () => setSaliendo(activo);
  const salir = saliendo === activo;
  return createPortal(<aside key={activo.tipo + activo.id}
    className={'bv-tarjeta-aviso bv-aviso-animado' + (salir ? ' bv-aviso-sale' : '')}
    data-pausa={pausa || !visible} aria-label={activo.titulo}
    style={{ '--bv-tiempo': activo.tipo === 'pagos' ? '15s' : '12s' }}
    onAnimationEnd={e => {
      if (e.target === e.currentTarget && e.animationName === 'bv-salir') {
        setActivo(null);
        setSaliendo(null);
      }
    }}>
    <span><Icono size={23} aria-hidden="true" /></span>
    <div><div role="status"><strong>{activo.titulo}</strong><p>{activo.texto}</p></div>
    <Link to={activo.ruta} onClick={cerrar}>{activo.accion} →</Link></div>
    <button type="button" aria-label="Cerrar aviso" onClick={cerrar}><X size={19} /></button>
    <i className="bv-reloj" aria-hidden="true" onAnimationEnd={cerrar} />
  </aside>, document.body);
}
