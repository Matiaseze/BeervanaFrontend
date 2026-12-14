import React, { useState } from 'react';
import { ShoppingBag } from 'react-feather';

function optimizada(url, ancho) {
  const origen = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(v\d+\/.*)$/;
  return url.replace(origen, '$1c_limit,w_' + ancho + ',f_auto,q_auto/$2');
}

// `loading` y `fetchPriority` se dejan configurar porque la primera foto del
// catálogo y la del detalle son el elemento LCP de su página: ahí hay que pedir
// la imagen cuanto antes, no diferirla. El resto sigue en lazy.
export default function ProductImage({
  product,
  className = '',
  loading = 'lazy',
  fetchPriority,
  sizes = '(max-width: 767px) 42vw, 270px',
  anchos = [240, 320, 560],
  ancho = 320,
}) {
  const [falloOptimizada, setFalloOptimizada] = useState(null);
  const [falloOriginal, setFalloOriginal] = useState(null);
  const original = product.imagen;
  if (!original || falloOriginal === original) {
    return <span className={`bv-home-noimage ${className}`}><ShoppingBag size={42} aria-hidden="true" /><span>Imagen no disponible</span></span>;
  }

  const miniatura = optimizada(original, ancho);
  const usarMiniatura = miniatura !== original && falloOptimizada !== original;
  return <img
    className={className}
    src={usarMiniatura ? miniatura : original}
    srcSet={usarMiniatura ? anchos.map(a => `${optimizada(original, a)} ${a}w`).join(', ') : undefined}
    sizes={usarMiniatura ? sizes : undefined}
    alt={product.nombre}
    loading={loading}
    fetchPriority={fetchPriority}
    decoding="async"
    onError={() => usarMiniatura ? setFalloOptimizada(original) : setFalloOriginal(original)}
  />;
}
