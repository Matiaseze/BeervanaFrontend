import { useEffect, useState } from 'react';
import { ShoppingBag, X } from 'react-feather';
import { useCart } from '../CartContext';
import './AvisoCarrito.css';

export default function AvisoCarrito() {
  const { avisoCarrito } = useCart();
  const [visible, setVisible] = useState(null);
  const [vencido, setVencido] = useState(null);
  const saliendo = Boolean(visible && (visible !== avisoCarrito || visible === vencido));

  const [pausa, setPausa] = useState(document.hidden);
  useEffect(() => {
    if (!visible && avisoCarrito !== vencido) setVisible(avisoCarrito);
  }, [avisoCarrito, vencido, visible]);
  useEffect(() => {
    const actualizar = () => setPausa(document.hidden);
    document.addEventListener('visibilitychange', actualizar);
    return () => document.removeEventListener('visibilitychange', actualizar);
  }, []);

  return (
    <div className="bv-cart-notice-slot">
      {visible && (
        <div
          className={`bv-cart-notice bv-aviso-animado ${saliendo ? 'bv-aviso-sale' : ''}`}
          data-pausa={pausa}
          onAnimationEnd={event => {
            if (event.target !== event.currentTarget || event.animationName !== 'bv-salir') return;
            setVisible(null);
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

            }}>
            <X size={18} aria-hidden="true" />
          </button>
          <i className="bv-reloj" aria-hidden="true" onAnimationEnd={() => setVencido(visible)} />
        </div>
      )}
    </div>
  );
}
