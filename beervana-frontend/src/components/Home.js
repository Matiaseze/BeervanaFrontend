import React, { useCallback, useEffect, useRef, useState } from 'react';
import Carousel from 'react-bootstrap/Carousel';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, MapPin, Package, Pause, Play, Plus, Truck, ShoppingBag } from 'react-feather';
import { useCart } from '../CartContext';
import useHomeSelection from '../hooks/useHomeSelection';
import useEnPantalla from '../hooks/useEnPantalla';
import useMedia from '../hooks/useMedia';
import OffersCarousel from './OffersCarousel';
import ProductImage from './ProductImage';
import { disponible, precio, precioVigente } from '../utils/catalogo';
import Footer from './Footer';
import img1 from '../assets/carousel/slide1-1440.webp';
import img1Mobile from '../assets/carousel/slide1-768.webp';
import img2 from '../assets/carousel/slide2-1280.webp';
import img2Mobile from '../assets/carousel/slide2-768.webp';


import reparto from '../assets/reparto.webp';
import './Home.css';
import './HomeDesign.css';

export { OffersCarousel };

const img0 = process.env.PUBLIC_URL + '/slide3-1440.webp';
const img0Mobile = process.env.PUBLIC_URL + '/slide3-768.webp';
const slides = [
  { image: img0, mobile: img0Mobile, width: 1440, title: 'Bienvenido a Beervana', text: 'Descubrí sabores únicos para cada ocasión' },
  { image: img1, mobile: img1Mobile, width: 1440, title: 'Cervezas artesanales', text: 'Elaboradas con pasión y tradición' },
  { image: img2, mobile: img2Mobile, width: 1280, title: 'Sabores para compartir', text: 'Para reuniones, momentos únicos y celebraciones' },
];
function BotonDestacado({ nombre, cantidad, agotado, agregar, reducedMotion }) {
  const [estado, setEstado] = useState('listo');
  const pausa = useRef(null);
  const pulso = useRef(null);

  useEffect(() => () => {
    window.clearTimeout(pausa.current);
    pulso.current?.cancel();
  }, []);

  const sumar = event => {
    if (!agregar()) return;

    window.clearTimeout(pausa.current);
    setEstado('contando');

    if (!reducedMotion) {
      pulso.current?.cancel();
      pulso.current = event.currentTarget.animate?.(
        [{ scale: '1' }, { scale: '1.19', offset: .38 }, { scale: '1' }],
        { duration: 270, easing: 'ease-out' }
      );
    }

    pausa.current = window.setTimeout(() => setEstado('saliendo'), 1400);
  };

  const mostrarCantidad = cantidad > 0 && estado !== 'listo';

  return (
    <button type="button" onClick={sumar} disabled={agotado}
      data-tooltip={agotado ? `Sin más unidades de ${nombre}` : `Agregar ${nombre} al carrito`}
      aria-label={`Agregar ${nombre} al carrito. Cantidad actual: ${cantidad}`}>
      {mostrarCantidad ? (
        <span
          className={`bv-home-featured-count${estado === 'saliendo' ? ' bv-home-featured-count-out' : ''}`}
          aria-hidden="true"
          onAnimationEnd={() => setEstado(actual => actual === 'saliendo' ? 'listo' : actual)}
        >{cantidad}</span>
      ) : <Plus size={21} aria-hidden="true" />}
    </button>
  );
}

const Portada = React.memo(function Portada({ reducedMotion }) {
  const [seccion, visible] = useEnPantalla();
  // Dar prioridad a la imagen principal sin bloquear la navegación manual.
  const [listo, setListo] = useState(false);
  const habilitarFotos = useCallback(() => setListo(true), []);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroFocused, setHeroFocused] = useState(false);
  return (
        <section ref={seccion} className="bv-home-hero" aria-label="Bienvenida" onFocusCapture={() => setHeroFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setHeroFocused(false); }}>
          <Carousel onSelect={habilitarFotos} interval={!listo || !visible || reducedMotion || heroPaused || heroFocused ? null : 4500} pause="hover" touch slide={!reducedMotion} prevLabel="Anterior" nextLabel="Siguiente">
            {slides.map((slide, index) => <Carousel.Item key={slide.title}>{(index === 0 || listo) && <img
                onLoad={index === 0 ? habilitarFotos : undefined}
                onError={index === 0 ? habilitarFotos : undefined}
                src={slide.image}
                srcSet={`${slide.mobile} 768w, ${slide.image} ${slide.width}w`}
                sizes="100vw"
                className="bv-home-hero-image"
                alt="" decoding="async"
                fetchPriority={index === 0 ? 'high' : 'low'}
                loading={index === 0 ? 'eager' : 'lazy'}
              />}<Carousel.Caption><h1>{slide.title}</h1><p>{slide.text}</p><Link to="/productos" className="bv-home-button">Explorar cervezas <ArrowRight size={18} /></Link></Carousel.Caption></Carousel.Item>)}
          </Carousel>
          {!reducedMotion && <button type="button" className="bv-home-hero-pause" aria-label={heroPaused ? 'Reanudar presentación' : 'Pausar presentación'} aria-pressed={heroPaused} onClick={() => setHeroPaused(value => !value)}>{heroPaused ? <Play size={17} /> : <Pause size={17} />}</button>}
        </section>
  );
});

export default function Home() {
  const { addToCart, cartItems } = useCart();
  return <Inicio addToCart={addToCart} cartItems={cartItems} />;
}

// Las consultas del contador y del costo de envío no cambian el contenido del inicio.
const Inicio = React.memo(function Inicio({ addToCart, cartItems }) {
  const reducedMotion = useMedia('(prefers-reduced-motion: reduce)');
  const {data,offers,loading,error,retry} = useHomeSelection();
  const cantidadEnCarrito = useCallback(product => cartItems.find(item => item.id === Number(product.id))?.cantidad ?? 0, [cartItems]);
  const remaining = product => Math.max(0, disponible(product) - cantidadEnCarrito(product));
  const add = product => addToCart({ ...product, stock: disponible(product) });
  const manualSelection = data.destacados.some(p => p.destacado);
  return (
    <>
      <main className="bv-home-v2">
        <Portada reducedMotion={reducedMotion} />
        <div className="bv-home-content">
          {loading && <p className="bv-home-feedback bv-home-loading" role="status">Buscando tus próximas favoritas…</p>}
          {error && <div className="bv-home-feedback" role="status"><p>No pudimos actualizar la selección de cervezas.</p><button type="button" className="bv-home-button" onClick={retry}>Reintentar</button></div>}
          {data.destacados.length > 0 && <section className="bv-home-showcase" aria-labelledby="bv-featured-title">
            <div className="bv-home-section-title"><h2 id="bv-featured-title">{manualSelection ? 'Selección Beervana' : 'Favoritas de la gente'}</h2><p>{manualSelection ? 'Elegidas por la casa para tu próxima juntada.' : 'Las más elegidas, listas para descubrir.'}</p><Link to="/productos" className="bv-home-outline">Ver catálogo <ChevronRight size={17} /></Link></div>
            <div className="bv-home-featured-grid">{data.destacados.map(product => {
              const cantidad = cantidadEnCarrito(product);
              return (
                <article className="bv-home-featured" key={product.id}>
                  <Link to={`/productos/${product.id}`} className="bv-home-pedestal" aria-label={`Ver ${product.nombre}`}><ProductImage product={product} /></Link>
                  <span className="bv-home-eyebrow">{product.estilo?.nombre || product.marca?.nombre}</span><Link to={`/productos/${product.id}`}><h3>{product.nombre}</h3></Link>
                  <div className="bv-home-featured-buy">
                    <strong>{precio(precioVigente(product))}</strong>
                    <BotonDestacado nombre={product.nombre} cantidad={cantidad}
                      agotado={!remaining(product)} agregar={() => add(product)} reducedMotion={reducedMotion} />
                  </div>
                </article>
              );
            })}</div>
          </section>}
          {!loading && !error && !data.destacados.length && <section className="bv-home-empty"><h2>Encontrá tu próxima favorita</h2><p>Explorá los estilos y marcas de nuestro catálogo.</p><Link to="/productos" className="bv-home-button">Ver cervezas <ArrowRight size={18} /></Link></section>}
          {offers.length > 0 && <OffersCarousel products={offers} onAdd={add} remaining={remaining} reducedMotion={reducedMotion} />}
          {!loading && <section className="bv-home-delivery" aria-labelledby="bv-delivery-title">
            <div className="bv-delivery-content"><h2 id="bv-delivery-title">De nuestra tienda a tu mesa</h2><p>Entregas rápidas y seguras.</p>
              <div className="bv-delivery-benefits"><div><Truck aria-hidden="true" /><strong>Trelew</strong><span>24 a 48 horas</span></div><div><Package aria-hidden="true" /><strong>Todo el país</strong><span>1 a 5 días</span></div><div><ShoppingBag aria-hidden="true" /><strong>Retiro en el local</strong><span>Sin cargo</span></div></div>
              <p className="bv-delivery-note">Plazos desde la confirmación de tu compra. Elegí cómo recibir tu pedido al finalizar.</p>
              <a className="bv-home-outline" href="https://www.google.com/maps/place/Universidad+Nacional+de+la+Patagonia+San+Juan+Bosco+-+Sede+Trelew/data=!4m2!3m1!1s0x0:0xc1b876370c365970?sa=X&ved=1t:2428&ictx=111" target="_blank" rel="noopener noreferrer"><MapPin size={17} /> Visitá nuestro local <ChevronRight size={17} /></a>
            </div><img className="bv-delivery-image" src={reparto} alt="Reparto de cervezas Beervana" width="621" height="325" loading="lazy" decoding="async" />
          </section>}
        </div>
      </main>
      {!loading && <Footer />}
    </>
  );
});
