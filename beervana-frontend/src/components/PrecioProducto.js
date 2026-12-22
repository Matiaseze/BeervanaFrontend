import { useEffect, useState } from 'react';
import { precio, precioVigente } from '../utils/catalogo';

export default function PrecioProducto({ product, detalle = false }) {
  const [, actualizar] = useState(0);
  useEffect(() => {
    if (!product.oferta_activa || !product.oferta_hasta) return;
    let timer;
    function revisar() {
      const ms = Date.parse(product.oferta_hasta) - Date.now();
      if (ms > 0) timer = setTimeout(revisar, Math.min(ms, 2147483647));
      else actualizar(n => n + 1);
    }
    revisar();
    return () => clearTimeout(timer);
  }, [product.oferta_activa, product.oferta_hasta]);
  const actual = precioVigente(product);
  const original = Number(product.precio);
  const descuento = Number(product.descuento_porcentaje) || Math.round(100 * (1 - actual / original));
  const oferta = product.oferta_activa && actual > 0 && actual < original && descuento > 0;
  return <div className="bv-precios">
    {oferta && <div className="bv-precio-anterior">
      <del><span className="visually-hidden">Precio anterior </span>{precio(original)}</del>
      <span className="bv-rebaja">{descuento}% OFF</span>
    </div>}
    <strong className={detalle ? 'bv-detail-price' : undefined}>
      <span className="visually-hidden">Precio vigente </span>{precio(actual)}
    </strong>
  </div>;
}
