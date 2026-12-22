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
  const [revision, setRevision] = useState(0);
  const solicitud = useRef(null);
  const resueltos = useRef(new Set());
  const montado = useRef(false);
  const [saliendo, setSaliendo] = useState(null);
  const interrumpido = useRef(null);
  useEffect(() => {
    montado.current = true;
    const enfocar = () => setVisible(!document.hidden && document.hasFocus());
    document.addEventListener('visibilitychange', enfocar);
    window.addEventListener('focus', enfocar);
    window.addEventListener('blur', enfocar);
    return () => {
      montado.current = false;
      document.removeEventListener('visibilitychange', enfocar);
      window.removeEventListener('focus', enfocar);
      window.removeEventListener('blur', enfocar);
    };
  }, []);

  useEffect(() => {
    if (!datos?.cuenta || !visible || pausa) return;
    const pendientes = (datos.avisos || []).filter(a => a.tipo === 'pagos' && !a.leido_en && a.reciente);
    const lista = pendientes.map(a => ({
      tipo: 'pagos', id: a.id, titulo: 'Pago acreditado', texto: 'Pedido ' + a.codigo + ' · Tu factura ya está disponible.',
      ruta: '/facturas/' + a.factura_id, accion: 'Ver factura'
    }));
    if (datos.novedades?.length) {
      for (const a of datos.novedades) {
        if (!a.reciente || !datos.preferencias['toast_' + a.tipo] || a.hasta <= datos.ahora) continue;
        const promo = a.tipo === 'promociones';
        if (!promo && pathname === '/productos/' + a.id) continue;
        if (promo && new URLSearchParams(search).get('promocion') === String(a.id)) continue;
        const renovada = promo && a.periodo > 1;
        lista.push({ ...a,
          titulo: !promo ? '¡Nueva cerveza en Beervana!' : renovada ? '¡Volvió esta promoción!' : 'Nueva promoción',
          detalle: !promo ? '¡Descubrí nuestra nueva incorporación!' : renovada
            ? '¡Tenés otra oportunidad para aprovecharla!' : '¡Descubrí las cervezas incluidas!',
          ruta: promo ? '/productos?promocion=' + a.id : '/productos/' + a.id,
          accion: promo ? 'Ver promoción' : 'Ver cerveza' });
      }
    }
    if (activo && !lista.some(a => a.tipo === activo.tipo && a.id === activo.id && a.clave === activo.clave)) {
      setActivo(null);
      return;
    }
    if (activo?.tipo === 'pagos') return;
    for (const a of lista) {
      if (activo && a.tipo !== 'pagos') break;
      if (a.tipo !== 'pagos' && interrumpido.current?.tipo === a.tipo && interrumpido.current.clave === a.clave) {
        interrumpido.current = null;
        setActivo(a);
        break;
      }
      const claveVista = 'bv-vistos-' + datos.cuenta + '|' + a.tipo + '-' + a.id +
        (a.periodo > 1 ? '-' + a.periodo : '');
      if (a.tipo === 'pagos') {
        if (!reclamar(claveVista)) continue;
        if (activo && saliendo !== activo) interrumpido.current = activo;
        setActivo(a);
        break;
      }
      if (a.avisada || resueltos.current.has(a.clave) || memoria.has(claveVista)) continue;
      if (solicitud.current) return;
      if (allowed('alerts')) {
        try {
          const vistos = JSON.parse(localStorage.getItem('bv-vistos-' + datos.cuenta) || '[]');
          if (vistos.includes(claveVista)) continue;
        } catch { /* El servidor también controla duplicados. */ }
      }
      // Reservar solo el aviso que cabe en pantalla, nunca el lote completo.
      solicitud.current = a.clave;
      api.patch('/avisos-de-pago/novedades', { accion: 'toast', claves: [a.clave] }, { timeout: 8000 })
        .then(({data}) => {
          solicitud.current = null;
          if (!montado.current) return;
          resueltos.current.add(a.clave);
          if (data.mostrar) {
            reclamar(claveVista);
            setActivo(actual => {
              if (!actual) return a;
              interrumpido.current = a;
              return actual;
            });
          } else setRevision(n => n + 1);
        })
        .catch(() => { solicitud.current = null; });
      break;
    }
  }, [datos, visible, pausa, revision, activo, pathname, search, saliendo]);

  if (!activo) return null;
  const Icono = activo.tipo === 'pagos' ? CheckCircle : activo.tipo === 'promociones' ? Tag : ShoppingBag;
  const cerrar = () => setSaliendo(activo);
  const salir = saliendo === activo;
  return createPortal(<aside key={activo.tipo + activo.id}
    className={'bv-tarjeta-aviso bv-aviso-animado' + (salir ? ' bv-aviso-sale' : '')}
    data-pausa={pausa || !visible} aria-label={activo.titulo}
    style={{ '--bv-tiempo': activo.tipo === 'pagos' ? '15s' : '60s' }}
    onAnimationEnd={e => {
      if (e.target === e.currentTarget && e.animationName === 'bv-salir') {
        setActivo(null);
        setSaliendo(null);
      }
    }}>
    <span><Icono size={23} aria-hidden="true" /></span>
    <div><div role="status"><strong>{activo.titulo}</strong><p>{activo.texto}</p>
      {activo.detalle && <p>{activo.detalle}</p>}</div>
    <Link to={activo.ruta} onClick={cerrar}>{activo.accion} →</Link></div>
    <button type="button" aria-label="Cerrar aviso" onClick={cerrar}><X size={19} /></button>
    <i className="bv-reloj" aria-hidden="true" onAnimationEnd={cerrar} />
  </aside>, document.body);
}
