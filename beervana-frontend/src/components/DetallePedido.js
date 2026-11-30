import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useCart } from '../CartContext';
import {
  obtenerPedido,
  cancelarPedido,
  confirmarPedido,
  estadoPagoMercadoPago,
} from '../services/pedidos';
import Footer from '../components/Footer';
import PagoMercadoPago from './PagoMercadoPago';
import './DetallePedido.css';
import CargaPedido from './CargaPedido';
import useActualizarPedidos from '../hooks/useActualizarPedidos';

const moneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

/**
 * Resumen del carrito antes de elegir cómo pagar y detalle del pedido guardado.
 *
 */
function DetallePedido({ desdeCarrito = false }) {
  const { codigo } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const {
    refrescarPedidoPendiente, crearPedidoDelCarrito, cartItems, cartCargado,
    carritoBloqueado, metodoEntrega, costoEnvio,
  } = useCart();

  const pedidoInicial = state?.pedido?.codigo === codigo && codigo ? state.pedido : null;
  const [pedidoGuardado, setPedido] = useState(pedidoInicial);
  const [cargando, setCargando] = useState(!pedidoInicial);
  const [error, setError] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [carritoAlEnviar, setCarritoAlEnviar] = useState([]);

  // Mercado Pago devuelve al cliente con ?pago=exito|pendiente|fallo
  const [parametros, setParametros] = useSearchParams();
  const [verificandoPago, setVerificandoPago] = useState(false);

  const consultaActiva = useRef(null);
  const estadoPedido = useRef(null);

  const cargar = useCallback(async (enSegundoPlano = false) => {
    if (enSegundoPlano && consultaActiva.current) return;
    const consulta = Symbol();
    consultaActiva.current = consulta;

    try {
      const { data } = await obtenerPedido(codigo);
      if (consultaActiva.current !== consulta) return;
      if (enSegundoPlano && estadoPedido.current !== data.estado) {
        void refrescarPedidoPendiente();
      }
      estadoPedido.current = data.estado;
      setError(null);
      setPedido(data);
    } catch {
      if (!enSegundoPlano && consultaActiva.current === consulta) {
        setError('No encontramos ese pedido.');
      }
    } finally {
      if (consultaActiva.current === consulta) {
        consultaActiva.current = null;
        if (!enSegundoPlano) setCargando(false);
      }
    }
  }, [codigo, refrescarPedidoPendiente]);

  useEffect(() => {
    if (desdeCarrito) return;
    setCargando(!pedidoInicial);
    setError(null);
    setPedido(pedidoInicial);
    estadoPedido.current = pedidoInicial?.estado ?? null;
    cargar(Boolean(pedidoInicial));
    return () => { consultaActiva.current = null; };
  }, [cargar, desdeCarrito, pedidoInicial]);

  const actualizar = useCallback(() => {
    if (!desdeCarrito && !procesando && !verificandoPago) return cargar(true);
  }, [cargar, desdeCarrito, procesando, verificandoPago]);
  useActualizarPedidos(actualizar);

  /**
   * Vuelta desde el checkout de Mercado Pago.
   *
   * No alcanza con leer ?pago=exito y creerle: ese parámetro lo pone MP en la
   * URL del navegador y cualquiera puede escribirlo a mano. Lo que decide es lo
   * que responde nuestro backend, que a su vez le pregunta a MP.
   *
   * Se consulta varias veces porque la acreditación no es instantánea: el
   * cliente puede volver antes de que MP termine de procesar, y una sola
   * consulta lo dejaría viendo "pendiente" sobre un pago que sí entró.
   */
  useEffect(() => {
    const resultado = parametros.get('pago');

    if (desdeCarrito || !resultado) return;

    // Se saca de la URL enseguida: si queda, un F5 vuelve a disparar todo esto
    // y el cliente ve los mismos avisos de nuevo sin haber hecho nada.
    setParametros({}, { replace: true });

    if (resultado === 'fallo') {
      toast.error('El pago no se pudo completar. Podés intentar de nuevo.');
      return;
    }

    let vigente = true;
    let intentos = 0;
    setVerificandoPago(true);

    const consultar = async () => {
      if (!vigente) return;

      try {
        const { data } = await estadoPagoMercadoPago(codigo);

        if (!vigente) return;

        if (data.pedido_estado === 'pagado') {
          setVerificandoPago(false);
          toast.success('¡Pago acreditado! Ya podés ver tu factura.');
          await refrescarPedidoPendiente();
          navigate('/compras');
          return;
        }

        if (data.pago?.estado === 'rechazado') {
          setVerificandoPago(false);
          toast.error('Mercado Pago rechazó el pago. Podés intentar de nuevo.');
          return;
        }

        // Hasta seis vueltas (unos 12 segundos). Más que eso es tenerlo mirando
        // un spinner: mejor decirle que se acredita solo y dejarlo seguir.
        if (++intentos < 6) {
          setTimeout(consultar, 2000);
          return;
        }

        setVerificandoPago(false);
        toast.info('El pago está en proceso. Te avisamos en «Compras» cuando se acredite.');
      } catch (err) {
        if (!vigente) return;
        setVerificandoPago(false);
        console.error('No se pudo verificar el pago:', err);
      }
    };

    consultar();

    return () => { vigente = false; };
  }, [codigo, desdeCarrito, parametros, setParametros, navigate, refrescarPedidoPendiente]);

  const handlePagarEnElLocal = async () => {
    try {
      setProcesando(true);
      if (desdeCarrito) {
        const { pedido } = await crearPedidoConMedio('local');
        navigate(`/pedidos/${pedido.codigo}/comprobante`, { replace: true });
      } else {
        await confirmarPedido(codigo);
        navigate(`/pedidos/${codigo}/comprobante`);
      }
    } catch (err) {
      const datos = err.response?.data;
      toast.error(datos?.error || datos?.message || 'No se pudo confirmar el pedido');
      if (desdeCarrito && err.response?.status === 409) navigate('/cart', { replace: true });
    } finally {
      setProcesando(false);
    }
  };

  const crearPedidoConMedio = medioPago => {
    setCarritoAlEnviar(cartItems);
    return crearPedidoDelCarrito(medioPago);
  };

  const iniciarPagoDelCarrito = async () => {
    try {
      return await crearPedidoConMedio('mercadopago');
    } catch (err) {
      if (err.response?.status === 409) navigate('/cart', { replace: true });
      throw err;
    }
  };

  const mostrarPagoDelCarrito = ({ pedido, pago }) => {
    navigate(`/pedidos/${pedido.codigo}`, { replace: true, state: { pedido, pago } });
  };

  const handleCancelar = async () => {
    if (desdeCarrito) {
      navigate('/cart', { replace: true });
      return;
    }

    if (!window.confirm('¿Cancelar el pedido? Se liberarán los productos reservados.')) return;
    try {
      setProcesando(true);
      await cancelarPedido(codigo);
      await refrescarPedidoPendiente();
      toast.success('Pedido cancelado. Los productos vuelven a estar disponibles.');
      navigate('/productos');
    } catch (err) {
      const datos = err.response?.data;
      toast.error(datos?.error || datos?.message || 'No se pudo cancelar el pedido');
    } finally {
      setProcesando(false);
    }
  };

  if (desdeCarrito ? !cartCargado : cargando) return <CargaPedido mensaje="Cargando pedido…" />;

  const carritoParaMostrar = carritoBloqueado && !cartItems.length ? carritoAlEnviar : cartItems;
  const itemsDelCarrito = desdeCarrito ? carritoParaMostrar.map(item => ({
    id: item.id,
    cerveza: { nombre: item.nombre },
    cantidad: item.cantidad,
    precio_unitario: item.precio,
    subtotal: item.precio * item.cantidad,
  })) : [];
  const envioDelCarrito = metodoEntrega === 'retiro' ? 0 : (costoEnvio ?? 0);
  const pedido = desdeCarrito ? {
    items: itemsDelCarrito,
    metodo_entrega: metodoEntrega,
    envio: envioDelCarrito,
    precio_total: itemsDelCarrito.reduce((total, item) => total + item.subtotal, envioDelCarrito),
  } : pedidoGuardado;

  if (error || !pedido || (desdeCarrito && !itemsDelCarrito.length)) {
    return (
      <>
        <main className="bv-order">
          <div className="bv-order-container bv-order-paper">
            <p role="alert">
              {error ?? (desdeCarrito ? 'Tu carrito está vacío.' : 'No encontramos ese pedido.')}
            </p>
            <button type="button" className="bv-order-button" onClick={() => navigate(desdeCarrito ? '/cart' : '/compras')}>
              {desdeCarrito ? 'Volver al carrito' : 'Ir a Compras'}
            </button>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const mercaderia = pedido.items.reduce((suma, item) => suma + Number(item.subtotal), 0);
  const sePuedePagar = desdeCarrito || ['pendiente', 'confirmado'].includes(pedido.estado);
  const retiro = pedido.metodo_entrega === 'retiro';
  const ocupado = procesando || verificandoPago || (desdeCarrito && carritoBloqueado);

  return (
    <>
      <main className="bv-order">
        <div className="bv-order-container">
          <div className={sePuedePagar ? 'bv-order-grid' : undefined}>
            <section className="bv-order-paper bv-order-receipt" aria-labelledby="bv-order-title">
              <header>
                <div className="bv-order-heading">
                  <h1 id="bv-order-title">{!desdeCarrito && sePuedePagar ? 'Pedido reservado' : 'Detalle del pedido'}</h1>
                  {!desdeCarrito && <span className="bv-order-badge">{sePuedePagar ? 'Pendiente de pago' : pedido.estado}</span>}
                </div>
                {!desdeCarrito && <p>Código <strong>{pedido.codigo}</strong></p>}
                {sePuedePagar && pedido.expira_en && (
                  <p className="bv-order-expiry">
                    Reserva vigente hasta el <strong>{new Date(pedido.expira_en).toLocaleString('es-AR')}</strong>.
                  </p>
                )}
              </header>
              <table className="bv-order-table">
                <thead>
                  <tr><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Precio unitario</th><th scope="col">Subtotal</th></tr>
                </thead>
                <tbody>
                  {pedido.items.map(item => (
                    <tr key={item.id}>
                      <th scope="row">{item.cerveza?.nombre ?? 'Producto'}</th>
                      <td><span className="bv-order-mobile-label" aria-hidden="true">Cantidad</span>{item.cantidad}</td>
                      <td><span className="bv-order-mobile-label" aria-hidden="true">Precio unitario</span>{moneda.format(item.precio_unitario)}</td>
                      <td><span className="bv-order-mobile-label" aria-hidden="true">Subtotal</span>{moneda.format(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <dl className="bv-order-totals">
                <div><dt>Mercadería</dt><dd>{moneda.format(mercaderia)}</dd></div>
                <div><dt>{retiro ? 'Retiro en el local' : 'Envío a domicilio'}</dt><dd>{retiro ? 'Sin cargo' : moneda.format(pedido.envio ?? 0)}</dd></div>
                <div className="bv-order-total"><dt>Total</dt><dd>{moneda.format(pedido.precio_total)}</dd></div>
              </dl>
            </section>

            {sePuedePagar && (
              <section className="bv-order-paper bv-order-payment" aria-labelledby="bv-payment-title">
                <h2 id="bv-payment-title">Elegí cómo pagar</h2>
                {verificandoPago ? (
                  <p role="status">Estamos confirmando tu pago con Mercado Pago…</p>
                ) : (
                  <PagoMercadoPago
                    codigo={pedido.codigo}
                    pagoInicial={pedidoInicial ? state?.pago : null}
                    iniciarDesdeCarrito={desdeCarrito ? iniciarPagoDelCarrito : undefined}
                    mostrarPagoDelCarrito={desdeCarrito ? mostrarPagoDelCarrito : undefined}
                    deshabilitado={ocupado}
                  />
                )}
                <button type="button" className="bv-order-button" disabled={ocupado} onClick={handlePagarEnElLocal}>
                  Pagar en el local
                </button>
                <p>Presentá el comprobante en el mostrador para abonar y recibir tu factura.</p>
              </section>
            )}
          </div>

          {sePuedePagar && (
            <div className="bv-order-cancellation">
              <button type="button" className="bv-order-button bv-order-danger" disabled={ocupado} onClick={handleCancelar}>
                <span aria-hidden="true">×</span> Cancelar pedido
              </button>
              <p>{desdeCarrito
                ? 'Volvés al carrito con tus productos.'
                : 'Al cancelar, se liberan los productos reservados.'}</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default DetallePedido;
