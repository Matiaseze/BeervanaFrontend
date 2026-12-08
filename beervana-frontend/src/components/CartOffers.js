import React from 'react';
import { useCart } from '../CartContext';
import { disponible } from '../utils/catalogo';
import useHomeSelection from '../hooks/useHomeSelection';
import useMedia from '../hooks/useMedia';
import OffersCarousel from './OffersCarousel';

export default function CartOffers({ disabled=false }) {
  const { cartItems, addToCart, carritoBloqueado } = useCart();
  const {offers,error,loading} = useHomeSelection();
  const reducedMotion = useMedia('(prefers-reduced-motion: reduce)');
  const quantities = new Map(cartItems.map(p => [Number(p.id),Number(p.cantidad)]));
  const remaining = p => Math.max(0,disponible(p)-(quantities.get(Number(p.id))||0));
  const products = offers.filter(p => remaining(p)>0).sort((a,b) => Number(quantities.has(Number(a.id)))-Number(quantities.has(Number(b.id))));
  // Una sugerencia nunca bloquea la compra por errores de red o falta de ofertas.
  if (loading || error || !products.length) return null;
  return <div className="bv-cart-offers"><OffersCarousel products={products} onAdd={p => addToCart({...p,stock:disponible(p)})}
    remaining={remaining} reducedMotion={reducedMotion} compact autoPlay disabled={disabled || carritoBloqueado}
    title="Sumá una buena oferta" subtitle="Un extra para tu próxima juntada." /></div>;
}
