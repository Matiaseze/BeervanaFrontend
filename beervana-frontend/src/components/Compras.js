import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Calendar, FileText, Package } from 'react-feather';
import { toast } from 'react-toastify';
import { listarPedidos, cancelarPedido } from '../services/pedidos';
import { obtenerFacturas } from '../services/factura';
import { useCart } from '../CartContext';
import Footer from './Footer';
import useActualizarPedidos from '../hooks/useActualizarPedidos';
import './Compras.css';

const ESTADOS = {
  pendiente: 'Pendiente de pago online',
  confirmado: 'Esperando pago en el local',
  pagado: 'Pagado',
  cancelado: 'Cancelado',
  vencido: 'Reserva vencida',
};

const FILTROS = [
  ['todos', 'Todos'],
  ['pendientes', 'Pendientes'],
  ['pagados', 'Pagados'],
  ['cerrados', 'Cancelados y vencidos'],
];

const moneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const fecha = value => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('es-AR') : 'Fecha no disponible';
};

export default function Compras() {
  const [pedidos, setPedidos] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [procesando, setProcesando] = useState(null);
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const { refrescarPedidoPendiente } = useCart();

  const consultas = useRef({ ultima: 0 });
  const consultaCompleta = useRef(false);
  const estadosPendientes = useRef(null);

  const cargar = useCallback(async (enSegundoPlano = false) => {
    if (enSegundoPlano && consultaCompleta.current) return;
    const consulta = ++consultas.current.ultima;
    if (!enSegundoPlano) {
      consultaCompleta.current = true;
      setCargando(true);
      setError('');
    }

    try {
      const [resPedidos, resFacturas] = await Promise.all([
        listarPedidos(),
        enSegundoPlano ? null : obtenerFacturas(),
      ]);
      if (consulta !== consultas.current.ultima) return;
      const pendientes = resPedidos.data
        .filter(pedido => ['pendiente', 'confirmado'].includes(pedido.estado))
        .map(pedido => pedido.id).sort().join(',');
      if (enSegundoPlano && pendientes !== estadosPendientes.current) {
        void refrescarPedidoPendiente();
      }
      estadosPendientes.current = pendientes;
      setPedidos(resPedidos.data);
      if (resFacturas) setFacturas(resFacturas.data);
    } catch {
      if (!enSegundoPlano && consulta === consultas.current.ultima) {
        setError('No pudimos cargar tus compras. Intentá nuevamente.');
      }
    } finally {
      if (!enSegundoPlano && consulta === consultas.current.ultima) {
        consultaCompleta.current = false;
        setCargando(false);
      }
    }
  }, [refrescarPedidoPendiente]);

  useEffect(() => {
    const seguimiento = consultas.current;
    cargar();
    return () => {
      seguimiento.ultima++;
      consultaCompleta.current = false;
    };
  }, [cargar]);
  const actualizar = useCallback(() => cargar(true), [cargar]);
  useActualizarPedidos(actualizar);

  const cancelar = async pedido => {
    if (!window.confirm('¿Cancelar este pedido y liberar los productos reservados?')) return;
    setProcesando(pedido.id);
    try {
      await cancelarPedido(pedido.codigo);
      toast.success('Pedido cancelado.');
      await cargar();
      // La cancelación ya se confirmó aunque falle la actualización del navbar.
      try { await refrescarPedidoPendiente(); } catch {}
    } catch (err) {
      toast.error(err.response?.data?.error || err.response?.data?.message || 'No se pudo cancelar el pedido.');
    } finally {
      setProcesando(null);
    }
  };

  const entradas = pedidos.map(pedido => ({
    ...pedido,
    clave: `pedido-${pedido.id}`,
    facturaId: pedido.factura?.id ?? facturas.find(f => String(f.pedido_id ?? f.pedido?.id) === String(pedido.id))?.id,
  }));
  // Las facturas anteriores al modelo de pedidos también siguen accesibles.
  const ids = new Set(pedidos.map(p => String(p.id)));
  facturas.forEach(factura => {
    const pedidoId = factura.pedido_id ?? factura.pedido?.id;
    if (pedidoId != null && ids.has(String(pedidoId))) return;
    entradas.push({
      clave: `factura-${factura.id}`,
      codigo: factura.pedido?.codigo,
      estado: 'pagado',
      facturaId: factura.id,
      created_at: factura.fecha ?? factura.created_at,
      precio_total: factura.precio_total,
      items: factura.pedido?.items,
    });
  });
  entradas.sort((a, b) => (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0));
  const visibles = entradas.filter(entrada => {
    const pendiente = ['pendiente', 'confirmado'].includes(entrada.estado);
    if (filtro === 'pendientes' && !pendiente) return false;
    if (filtro === 'pagados' && entrada.estado !== 'pagado') return false;
    if (filtro === 'cerrados' && !['cancelado', 'vencido'].includes(entrada.estado)) return false;
    return String(entrada.codigo ?? `Factura #${entrada.facturaId}`).toLowerCase().includes(busqueda.trim().toLowerCase());
  });

  return (
    <>
      <main className="bv-purchases">
        <div className="bv-purchases-container">
          <h1>Mis compras</h1>
          <p>Tus pedidos y comprobantes, en un solo lugar.</p>
          <div className="bv-purchases-filters" role="group" aria-label="Filtrar por estado">
            {FILTROS.map(([valor, etiqueta]) => (
              <button type="button" key={valor} aria-pressed={filtro === valor}
                onClick={() => setFiltro(valor)}>{etiqueta}</button>
            ))}
          </div>
          <label className="bv-purchases-search">
            <Search size={20} aria-hidden="true" />
            <span className="visually-hidden">Buscar por código de pedido</span>
            <input type="search" placeholder="Buscar por código de pedido" value={busqueda}
              onChange={event => setBusqueda(event.target.value)} />
          </label>

          {cargando ? <p role="status">Cargando tus compras…</p> : error ? (
            <div role="alert"><p>{error}</p><button type="button" className="bv-purchase-button" onClick={() => cargar()}>Reintentar</button></div>
          ) : (
            <>
              <p className="bv-purchases-count" role="status">{visibles.length} resultados</p>
              {!visibles.length && (
                <div className="bv-purchases-empty">
                  <Package size={32} aria-hidden="true" />
                  <p>{entradas.length ? 'No encontramos pedidos con esos filtros.' : 'Todavía no tenés compras ni pedidos.'}</p>
                  <Link className="bv-purchase-button" to="/productos">Explorar cervezas</Link>
                </div>
              )}
              <div className="bv-purchases-list">
                {visibles.map(pedido => {
                  const activo = ['pendiente', 'confirmado'].includes(pedido.estado);
                  const ocupado = procesando === pedido.id && procesando !== null;
                  return (
                    <article className="bv-purchase" key={pedido.clave}>
                      <div className="bv-purchase-code">
                        <span>{pedido.codigo ? 'Pedido' : 'Factura'}</span>
                        <h2>{pedido.codigo ?? `#${pedido.facturaId}`}</h2>
                      </div>
                      <div className="bv-purchase-status">
                        <span className={`bv-purchase-badge bv-purchase-${pedido.estado}`}>{ESTADOS[pedido.estado] ?? pedido.estado}</span>
                        {activo && pedido.expira_en && <small>Reserva hasta el {new Date(pedido.expira_en).toLocaleString('es-AR')}</small>}
                      </div>
                      <div className="bv-purchase-info">
                        <span><Calendar size={16} aria-hidden="true" />{fecha(pedido.created_at)}</span>
                        {Array.isArray(pedido.items) && <span><Package size={16} aria-hidden="true" />{pedido.items.length} productos distintos</span>}
                        <strong>Total {moneda.format(pedido.precio_total)}</strong>
                      </div>
                      <div className="bv-purchase-actions">
                        {activo && <Link className="bv-purchase-button bv-purchase-primary" to={`/pedidos/${pedido.codigo}`}>Continuar pago</Link>}
                        {pedido.estado === 'confirmado' && <Link className="bv-purchase-button" to={`/pedidos/${pedido.codigo}/comprobante`}><FileText size={16} aria-hidden="true" />Ver comprobante</Link>}
                        {pedido.facturaId != null && <Link className="bv-purchase-button" to={`/facturas/${pedido.facturaId}`}><FileText size={16} aria-hidden="true" />Ver factura</Link>}
                        {pedido.codigo && <Link className="bv-purchase-button" to={`/pedidos/${pedido.codigo}`}>Ver detalle</Link>}
                        {activo && <button type="button" className="bv-purchase-button bv-purchase-danger" disabled={ocupado} onClick={() => cancelar(pedido)}>{ocupado ? 'Cancelando…' : 'Cancelar pedido'}</button>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
