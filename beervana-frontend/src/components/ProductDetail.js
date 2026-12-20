import {remember} from '../utils/consent';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart } from 'react-feather';
import api from '../services/api';
import { useCart } from '../CartContext';
import { disponible, precioVigente, precio } from '../utils/catalogo';
import ProductImage from './ProductImage';
import Footer from './Footer';
import './Catalogo.css';
export default function ProductDetail() {
  const {
    id
  } = useParams();
  const location = useLocation();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [attempt, setAttempt] = useState(0);
  const {
    cartItems,
    addToCart
  } = useCart();
  const back = '/productos' + (location.state?.catalogSearch ? `?${location.state.catalogSearch}` : '');
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setProduct(null);
    setQuantity('1');
    api.get(`/cervezas/${encodeURIComponent(id)}`, {
      signal: controller.signal
    }).then(res => {
      if (!res.data?.id) throw new Error('Respuesta inválida');
      if (controller.signal.aborted) return;
      remember('products',String(res.data.id));
      setProduct(res.data);
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.response?.status === 404 ? 'Esta cerveza no está en el catálogo.' : 'No pudimos cargar esta cerveza. Intentá nuevamente.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    window.scrollTo(0, 0);
    return () => controller.abort();
  }, [id, attempt]);
  const remaining = product ? Math.max(0, disponible(product) - (cartItems.find(i => i.id === product.id)?.cantidad || 0)) : 0;
  const units = Number(quantity);
  const valid = Number.isInteger(units) && units >= 1 && units <= remaining;
  return <><main className="bv-catalog bv-detail-page"><div className="bv-catalog-container"><Link className="bv-back" to={back}><ArrowLeft size={18} /> Volver al catálogo</Link>
 {loading ? <article className="bv-detail bv-detail-esqueleto" key="esqueleto"><p className="bv-oculto" role="status">Cargando cerveza…</p><div className="bv-detail-photo" aria-hidden="true" /><div className="bv-detail-content" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /></div></article> : error ? <div className="bv-message" role="alert"><h1>{error}</h1><button className="bv-outline" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></div> : product && <article className="bv-detail" key="ficha">
  <div className="bv-detail-photo"><ProductImage product={product} loading="eager" fetchPriority="high" ancho={560} anchos={[320, 560, 800, 1080]} sizes="(max-width: 767px) 88vw, 540px" /></div>
  <div className="bv-detail-content"><span className="bv-brand">{product.marca?.nombre}</span><h1>{product.nombre}</h1><p className="bv-detail-description">{product.descripcion || 'Conocé sus características y elegí cómo disfrutarla.'}</p><strong className="bv-detail-price">{precio(precioVigente(product))}</strong><p className="bv-stock" role="status">{disponible(product) ? `${disponible(product)} unidades disponibles` : 'Por ahora, sin stock'}</p>
   <div className="bv-buy-row"><label className="bv-quantity">Cantidad<div><button aria-label="Reducir cantidad" disabled={!remaining || units <= 1} onClick={() => setQuantity(String(Math.max(1, (units || 1) - 1)))}>−</button><input type="number" aria-label="Cantidad de unidades" min="1" max={remaining || 1} step="1" disabled={!remaining} value={quantity} onChange={e => setQuantity(e.target.value)} /><button aria-label="Aumentar cantidad" disabled={!remaining || units >= remaining} onClick={() => setQuantity(String(Math.min(remaining, (units || 0) + 1)))}>+</button></div></label><button className="bv-primary" disabled={!valid} onClick={() => addToCart({
                ...product,
                stock: disponible(product)
              }, units)}><ShoppingCart size={19} /> Agregar al carrito</button></div>
   {!!remaining && !valid && <p className="bv-error" role="status">Elegí entre 1 y {remaining} unidades.</p>}{!remaining && disponible(product) > 0 && <p>Ya tenés las unidades disponibles en tu carrito.</p>}
   <dl className="bv-specs">{[['Marca', product.marca?.nombre], ['Estilo', product.estilo?.nombre], ['Alcohol', product.graduacion != null ? `${product.graduacion}%` : null], ['Amargor', product.ibu != null ? `${product.ibu} IBU` : null], ['Capacidad', product.capacidad], ['Envase', product.tipo_envase]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'No informado'}</dd></div>)}</dl>
  </div></article>}
 </div></main><Footer /></>;
}
