import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Minus, Plus, Trash2, ShoppingBag, X } from 'react-feather';
import { toast } from 'react-toastify';
import { useAuth } from '../AuthContext';
import { useCart } from '../CartContext';
import Footer from './Footer';
import CartOffers from './CartOffers';
import CargaPedido from './CargaPedido';
import './Cart.css';

const moneda = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

function Cart() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    cartItems,
    removeFromCart,
    clearCart,
    setCartItems,
    metodoEntrega,
    setMetodoEntrega,
    costoEnvio,
    refrescarPreciosCarrito,
    cartCargado,
    carritoBloqueado,
    errorCarrito,
    sincronizando,
    reintentarCarrito
  } = useCart();

  const [isLoading, setIsLoading] = useState(false);
  const [preparandoPedido, setPreparandoPedido] = useState(false);

  // Releer precios al volver al carrito: una oferta pudo vencer mientras navegaba.
  const itemsRef = useRef(cartItems);
  itemsRef.current = cartItems;
  useEffect(() => {
    if (cartCargado && !errorCarrito) refrescarPreciosCarrito(itemsRef.current).catch(() => {
      toast.info('No pudimos actualizar los precios. Los verificaremos al continuar.');
    });
  }, [cartCargado, errorCarrito, refrescarPreciosCarrito]);

  // CartContext ya persiste en localStorage cuando cambia cartItems, así que
  // acá alcanza con actualizar el estado.
  const cambiarCantidad = (id, delta) => {
    const item = cartItems.find(ci => ci.id === id);
    if (!item) return;

    const nuevaCantidad = item.cantidad + delta;
    if (nuevaCantidad < 1) return;

    if (typeof item.stock === 'number' && nuevaCantidad > item.stock) {
      toast.error(`Solo quedan ${item.stock} unidades de ${item.nombre}`);
      return;
    }

    setCartItems(cartItems.map(ci =>
      ci.id === id ? { ...ci, cantidad: nuevaCantidad } : ci
    ));
  };

  const handleSumar = (id) => cambiarCantidad(id, 1);
  const handleRestar = (id) => cambiarCantidad(id, -1);

  const handleQuitar = (id) => {
    removeFromCart(id); // Quita el ítem completamente del estado
  };

  const confirmacion = useRef(null);
  const vaciando = useRef(false);
  const unidades = cartItems.reduce((n, item) => n + Number(item.cantidad), 0);
  const cancelar = () => confirmacion.current?.close();
  const handleVaciar = async () => {
    if (vaciando.current || carritoBloqueado || !cartItems.length) return;
    vaciando.current = true;
    cancelar();
    setIsLoading(true);
    try {
      await clearCart();
    } finally {
      vaciando.current = false;
      setIsLoading(false);
    }
  };

  const handleComprar = async () => {
    if (!isAuthenticated) {
      sessionStorage.setItem('beervana_checkout_return', '/cart');
      navigate('/login');
      return;
    }
    if (carritoBloqueado) return;
    setPreparandoPedido(true);
    try {
      const actuales = await refrescarPreciosCarrito(cartItems);
      if (!actuales) { toast.error('No pudimos verificar los precios. Volvé a intentarlo.'); return; }
      const cambio = actuales.length !== cartItems.length || actuales.some(item => {
        const previo = cartItems.find(p => p.id === item.id);
        return !previo || Number(previo.precio) !== Number(item.precio) || previo.cantidad !== item.cantidad;
      });
      if (cambio) { toast.info('Actualizamos tu carrito. Revisá los precios y continuá la compra.'); return; }
      navigate('/pago');
    } catch (err) {
      toast.error('No pudimos verificar los precios. Volvé a intentarlo.');
    } finally { setPreparandoPedido(false); }
  };

  const total = cartItems.reduce((sum, item) => sum + item.precio * item.cantidad, 0);

  // El costo lo dicta el backend (GET /costo-envio) y el retiro en el local no
  // paga envío. Mientras no haya llegado la respuesta se muestra un guion en
  // vez de un número inventado.
  const envioConocido = costoEnvio !== null;
  const shipping = metodoEntrega === 'retiro' ? 0 : (costoEnvio ?? 0);
  const finalTotal = total + shipping;

  if (preparandoPedido) return <CargaPedido mensaje="Cargando pedido…" />;

  return (
    <>
      <dialog className="bv-vaciar" ref={confirmacion} aria-labelledby="bv-vaciar-titulo" aria-describedby="bv-vaciar-info"
        onClick={e => { if (e.target === e.currentTarget) cancelar(); }}>
        <section>
          <button type="button" className="bv-vaciar-x" onClick={cancelar} aria-label="Cerrar confirmación"><X size={21} /></button>
          <span className="bv-vaciar-icono"><Trash2 size={25} aria-hidden="true" /></span>
          <h2 id="bv-vaciar-titulo">¿Vaciar el carrito?</h2>
          <p id="bv-vaciar-info">Se {unidades === 1 ? 'quitará la única unidad' : 'quitarán las ' + unidades + ' unidades'} de tu carrito. Esta acción no se puede deshacer.</p>
          <div>
            <button type="button" className="bv-conservar" onClick={cancelar}>Cancelar</button>
            <button type="button" className="bv-confirmar" onClick={handleVaciar} disabled={isLoading || carritoBloqueado || !cartItems.length}>Sí, vaciar carrito</button>
          </div>
        </section>
      </dialog>
      <main className="bv-cart">
        <div className="bv-cart-container">
          <Link className="bv-cart-back" to="/productos">
            <ArrowLeft size={18} aria-hidden="true" /> Seguir comprando
          </Link>
          <div className="bv-cart-heading">
            <h1>Tu carrito</h1>
            {cartItems.length > 0 && (
              <button type="button" className="bv-cart-clear" disabled={isLoading || carritoBloqueado} aria-haspopup="dialog" onClick={() => {
                confirmacion.current.showModal();
                confirmacion.current.querySelector('.bv-conservar').focus();
              }}>
                <Trash2 size={17} aria-hidden="true" />
                {isLoading ? 'Procesando…' : 'Vaciar carrito'}
              </button>
            )}
          </div>
          {errorCarrito && <div className="alert alert-warning" role="alert"><p>{errorCarrito}</p><button type="button" className="bv-cart-secondary" disabled={sincronizando} onClick={reintentarCarrito}>{sincronizando ? 'Sincronizando…' : 'Reintentar sincronización'}</button></div>}
          {!cartCargado ? <p role="status">Cargando tu carrito…</p> : cartItems.length === 0 ? (
            <section className="bv-cart-empty">
              <ShoppingBag size={42} aria-hidden="true" />
              <h2>Tu carrito está vacío</h2>
              <Link className="bv-cart-primary" to="/productos">Ver productos</Link>
            </section>
          ) : (
            <div className="bv-cart-layout">
              <section className="bv-cart-list" aria-label="Productos del carrito">
                {cartItems.map(item => (
                  <article className="bv-cart-item" key={item.id}>
                    <div className="bv-cart-photo">
                      {item.imagen_url && <img src={item.imagen_url} alt="" />}
                    </div>
                    <div className="bv-cart-item-info">
                      <h2>{item.nombre}</h2>
                      <p>{item.capacidad && `${item.capacidad} · `}{moneda.format(item.precio)} por unidad</p>
                      <div className="bv-cart-item-actions">
                        <div className="bv-cart-quantity">
                          <button type="button" onClick={() => handleRestar(item.id)}
                            disabled={isLoading || carritoBloqueado || item.cantidad <= 1}
                            aria-label={`Restar una unidad de ${item.nombre}`}>
                            <Minus size={16} aria-hidden="true" />
                          </button>
                          <span aria-live="polite">{item.cantidad}</span>
                          <button type="button" onClick={() => handleSumar(item.id)}
                            disabled={isLoading || carritoBloqueado || (typeof item.stock === 'number' && item.cantidad >= item.stock)}
                            aria-label={`Agregar una unidad de ${item.nombre}`}>
                            <Plus size={16} aria-hidden="true" />
                          </button>
                        </div>
                        <strong className="bv-cart-subtotal">{moneda.format(item.precio * item.cantidad)}</strong>
                        <button type="button" className="bv-cart-remove" disabled={isLoading || carritoBloqueado}
                          onClick={() => handleQuitar(item.id)} aria-label={`Quitar ${item.nombre} del carrito`}>
                          <Trash2 size={19} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </section>
              <section className="bv-cart-summary" aria-labelledby="bv-cart-summary-title">
                <h2 id="bv-cart-summary-title">Resumen de compra</h2>
                <fieldset>
                  <legend>¿Cómo lo querés recibir?</legend>
                  <label>
                    <input type="radio" name="metodoEntrega" value="envio"
                      checked={metodoEntrega === 'envio'} onChange={() => setMetodoEntrega('envio')} />
                    Envío a domicilio
                  </label>
                  <label>
                    <input type="radio" name="metodoEntrega" value="retiro"
                      checked={metodoEntrega === 'retiro'} onChange={() => setMetodoEntrega('retiro')} />
                    Retiro en el local (sin cargo)
                  </label>
                </fieldset>
                <dl>
                  <div><dt>Subtotal</dt><dd>{moneda.format(total)}</dd></div>
                  <div><dt>Envío</dt><dd>{envioConocido || metodoEntrega === 'retiro' ? moneda.format(shipping) : 'Por confirmar'}</dd></div>
                  <div className="bv-cart-total">
                    <dt>{envioConocido || metodoEntrega === 'retiro' ? 'Total' : 'Total de productos'}</dt>
                    <dd>{moneda.format(finalTotal)}</dd>
                  </div>
                </dl>
                <button type="button" className="bv-cart-primary" disabled={isLoading || carritoBloqueado} onClick={handleComprar}>
                  Continuar compra <ArrowRight size={20} aria-hidden="true" />
                </button>
              </section>
              <CartOffers disabled={isLoading || carritoBloqueado} />
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default Cart;
