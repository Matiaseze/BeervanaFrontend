import React, { useState } from 'react';
import { ShoppingBag } from 'react-feather';

export default function ProductImage({ product, className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null);
  return product.imagen && failedUrl !== product.imagen
    ? <img className={className} src={product.imagen} alt={product.nombre} loading="lazy" onError={() => setFailedUrl(product.imagen)} />
    : <span className={`bv-home-noimage ${className}`}><ShoppingBag size={42} aria-hidden="true" /><span>Imagen no disponible</span></span>;
}
