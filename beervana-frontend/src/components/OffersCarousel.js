import React, { useEffect, useId, useState } from 'react';
import Carousel from 'react-bootstrap/Carousel';
import useEnPantalla from '../hooks/useEnPantalla';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Plus } from 'react-feather';
import { precio, precioVigente } from '../utils/catalogo';
import useMedia from '../hooks/useMedia';
import ProductImage from './ProductImage';
import './OffersCarousel.css';

function OfferTicket({ product, onAdd, remaining, disabled }) {
  return <article className="bv-offer-ticket">
    <Link to={`/productos/${product.id}`} className="bv-ticket-photo" aria-label={`Ver ${product.nombre}`}><ProductImage product={product} /></Link>
    <div className="bv-ticket-info">
      <span className="bv-home-eyebrow">{product.estilo?.nombre || product.marca?.nombre}</span>
      <Link to={`/productos/${product.id}`}><h3>{product.nombre}</h3></Link>
      <span className="bv-ticket-discount">Oferta{product.descuento_porcentaje > 0 ? ` −${product.descuento_porcentaje}%` : ''}</span>
      <div className="bv-ticket-prices"><del>{precio(product.precio)}</del><strong>{precio(precioVigente(product))}</strong></div>
      <button type="button" onClick={() => onAdd(product)} disabled={disabled || !remaining} className="bv-home-button bv-home-button-brown" aria-label={`Agregar ${product.nombre} al carrito`}>
        {remaining ? <>Agregar <Plus size={16} aria-hidden="true" /></> : 'Máximo en carrito'}
      </button>
    </div>
  </article>;
}

// Un solo componente para el home y el carrito; en el carrito autoPlay=false.
export default function OffersCarousel({ products, onAdd, remaining, reducedMotion=false, compact=false, autoPlay=true, disabled=false, title='Ofertas para aprovechar', subtitle='Una buena oportunidad para brindar.' }) {
  const [seccion, visible] = useEnPantalla();
  const [visitadas, setVisitadas] = useState(() => new Set([0]));
  const mobile = useMedia('(max-width: 767px)');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const headingId = useId();
  const size = mobile ? 1 : 2;
  const pages = Array.from({length:Math.ceil(products.length/size)},(_,i) => products.slice(i*size,(i+1)*size));
  useEffect(() => {setIndex(0);},[mobile]);
  const active = Math.min(index,Math.max(0,pages.length-1));
  if (!products.length) return null;
  function irA(pagina) {
    setVisitadas(prev => prev.has(pagina) ? prev : new Set([...prev, pagina]));
    setIndex(pagina);
  }
  return <section ref={seccion} className={`bv-offers bv-home-offers${compact ? ' bv-offers-compact' : ''}`} aria-labelledby={headingId}
    onFocusCapture={() => setFocused(true)} onBlurCapture={e => {if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);}}>
    <div className="bv-home-section-title"><h2 id={headingId}>{title}</h2><p>{subtitle}</p></div>
    <Carousel activeIndex={active} onSelect={irA} interval={visible && autoPlay && pages.length>1 && !paused && !focused && !reducedMotion ? 6500 : null}
      controls={false} indicators={false} touch pause="hover" slide={!reducedMotion} aria-label="Ofertas de cervezas">
      {pages.map((page,i) => <Carousel.Item key={i}><div className="bv-ticket-grid">{(compact || !autoPlay || i === active || visitadas.has(i)) && page.map(p => <OfferTicket key={p.id} product={p} onAdd={onAdd} remaining={remaining(p)} disabled={disabled} />)}</div></Carousel.Item>)}
    </Carousel>
    {pages.length>1 && <div className="bv-offers-controls">
      <button type="button" aria-label="Ofertas anteriores" onClick={() => irA((active-1+pages.length)%pages.length)}><ChevronLeft size={21} aria-hidden="true" /></button>
      <div className="bv-offers-dots">{pages.map((_,i) => <button type="button" key={i} aria-label={`Ver ofertas, página ${i+1}`} aria-current={active===i ? 'true' : undefined} onClick={() => irA(i)} />)}</div>
      <button type="button" aria-label="Ofertas siguientes" onClick={() => irA((active+1)%pages.length)}><ChevronRight size={21} aria-hidden="true" /></button>
      {autoPlay && !reducedMotion && <button type="button" aria-label={paused ? 'Reanudar ofertas' : 'Pausar ofertas'} aria-pressed={paused} onClick={() => setPaused(v => !v)}>{paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}</button>}
    </div>}
    <p className="bv-home-price-note">Precios sujetos a la vigencia de la oferta hasta reservar tu pedido.</p>
  </section>;
}
