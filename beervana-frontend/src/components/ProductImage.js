import React, { useState } from 'react';
import { ShoppingBag } from 'react-feather';

function optimizada(url, ancho) {
  const origen = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(v\d+\/.*)$/;
  return url.replace(origen, '$1c_limit,w_' + ancho + ',f_auto,q_auto/$2');
}

export default function ProductImage({ product, className = '' }) {
  const [falloOptimizada, setFalloOptimizada] = useState(null);
  const [falloOriginal, setFalloOriginal] = useState(null);
  const original = product.imagen;
  if (!original || falloOriginal === original) {
    return <span className={`bv-home-noimage ${className}`}><ShoppingBag size={42} aria-hidden="true" /><span>Imagen no disponible</span></span>;
  }

  const miniatura = optimizada(original, 320);
  const usarMiniatura = miniatura !== original && falloOptimizada !== original;
  return <img
    className={className}
    src={usarMiniatura ? miniatura : original}
    srcSet={usarMiniatura ? `${optimizada(original, 240)} 240w, ${miniatura} 320w, ${optimizada(original, 560)} 560w` : undefined}
    sizes={usarMiniatura ? '(max-width: 767px) 42vw, 270px' : undefined}
    alt={product.nombre}
    loading="lazy"
    decoding="async"
    onError={() => usarMiniatura ? setFalloOptimizada(original) : setFalloOriginal(original)}
  />;
}
