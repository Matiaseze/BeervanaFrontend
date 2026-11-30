import { useEffect, useState } from 'react';
import { ShoppingBag, X } from 'react-feather';
import { useCart } from '../CartContext';
import './AvisoCarrito.css';

export default function AvisoCarrito() {
  const { avisoCarrito } = useCart();
  const [visible, setVisible] = useState(null);
  const [vencido, setVencido] = useState(null);
  const saliendo = Boolean(visible && (visible !== avisoCarrito || visible === vencido));

  useEffect(() => {
    if (!visible && avisoCarrito !== vencido) setVisible(avisoCarrito);
  }, [avisoCarrito, vencido, visible]);

  useEffect(() => {
    if (!visible || saliendo) return;
    const timer = window.setTimeout(() => setVencido(visible), 4500);
    return () => window.clearTimeout(timer);
  }, [saliendo, visible]);

  return (
    <div className="bv-cart-notice-slot">
      {visible && (
        <div
          className={`bv-cart-notice ${saliendo ? 'bv-cart-notice-out' : 'bv-cart-notice-in'}`}
          onAnimationEnd={event => {
            if (event.target !== event.currentTarget || event.animationName !== 'bv-cart-notice-exit') return;
            setVisible(avisoCarrito === vencido ? null : avisoCarrito);
          }}
        >
          <span className="bv-cart-notice-icon"><ShoppingBag size={18} aria-hidden="true" /></span>
          <div className="bv-cart-notice-copy" role="status" aria-atomic="true">
            <strong>{visible.nombre}</strong>
            <span>{visible.cantidad === 1 ? '1 unidad en el carrito' : `${visible.cantidad} unidades en el carrito`}</span>
          </div>
          <button type="button" className="bv-cart-notice-close" aria-label="Cerrar aviso del carrito"
            onClick={() => {
              setVencido(visible);
              setVisible(null);
            }}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
