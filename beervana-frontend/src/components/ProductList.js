import {historyData, remember} from '../utils/consent';
import History from './History';
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Search, Sliders, ShoppingCart, X } from 'react-feather';
import api from '../services/api';
import { useCart } from '../CartContext';
import Footer from './Footer';
import ProductImage from './ProductImage';
import PrecioProducto from './PrecioProducto';
import { buscaPromociones, disponible, filtrar, opciones, texto } from '../utils/catalogo';
import './Catalogo.css';
export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [params, setParams] = useSearchParams();
  const promocion = params.get('promocion');
  const vigentes = !promocion && buscaPromociones(params.get('q'));
  const [nombrePromo, setNombrePromo] = useState('');
  const restored = React.useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    const saved = historyData().filters;
    if (!params.toString() && saved) setParams(saved.value, { replace: true });
  }, [params,setParams]);
  function change(next, config) {
    const saved = new URLSearchParams(next);
    ['q','pagina','promocion'].forEach(k => saved.delete(k));
    for (const key of Array.from(saved.keys())) {
      if (!['orden','marca','estilo','min','max','envase','alcohol'].includes(key)) saved.delete(key);
    }
    remember('filters',saved.toString());
    setParams(next, config);
  }
  const [open, setOpen] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const {
    addToCart,
    cartItems
  } = useCart();
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setNombrePromo('');
    api.get('/cervezas', {
      params: promocion ? { promocion } : vigentes ? { vigentes: 1 } : undefined,
      signal: controller.signal
    }).then(res => {
      if (controller.signal.aborted) return;
      const lista = Array.isArray(res.data) ? res.data : res.data?.productos;
      if (!Array.isArray(lista)) throw new Error('Formato inesperado');
      setNombrePromo(res.data.nombre || '');
      setProducts(lista);
    }).catch(err => {
      if (!controller.signal.aborted) setError('No pudimos cargar las cervezas. Intentá nuevamente.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt, promocion, vigentes]);
  const brands = useMemo(() => opciones(products, 'marca'), [products]);
  const styles = useMemo(() => opciones(products, 'estilo'), [products]);
  const packages = useMemo(() => [...new Set(products.map(p => p.tipo_envase).filter(Boolean))].sort(), [products]);

  useEffect(() => {
    if (!vigentes && !promocion) return;
    const ahora = Date.now();
    const fin = products.reduce((proximo, p) => {
      const ms = Date.parse(p.oferta_hasta);
      return ms > ahora ? Math.min(ms, proximo) : proximo;
    }, Infinity);
    if (!Number.isFinite(fin)) return;
    const timer = setTimeout(() => setProducts(prev => prev.slice()), Math.min(fin - ahora + 5, 2147483647));
    return () => clearTimeout(timer);
  }, [products, vigentes, promocion]);
  const filtered = useMemo(() => filtrar(products, params), [products, params]);
  const pages = Math.max(1, Math.ceil(filtered.length / 12));
  const page = Math.min(pages, Math.max(1, Number.parseInt(params.get('pagina'), 10) || 1));
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    next.delete('pagina');
    value ? next.set(key, value) : next.delete(key);
    change(next, {
      replace: key === 'q'
    });
  };
  const toggle = (key, value) => {
    if (params.getAll(key).includes(value)) {
      remove(key, value);
      return;
    }
    const next = new URLSearchParams(params);
    next.append(key, value);
    next.delete('pagina');
    change(next);
  };
  const setPriceRange = (min, max) => {
    const next = new URLSearchParams(params);
    next.delete('pagina');
    for (const [key, value] of [['min', min], ['max', max]]) {
      if (value === '') next.delete(key);
      else next.set(key, value);
    }
    change(next);
  };
  const clearFilters = () => {
    const next = new URLSearchParams(params);
    ['marca', 'estilo', 'min', 'max', 'envase', 'alcohol', 'promocion', 'pagina'].forEach(key => next.delete(key));
    setResetVersion(version => version + 1);
    change(next);
  };
  const labels = {
    q: 'Búsqueda',
    min: 'Desde $',
    max: 'Hasta $',
    envase: 'Envase',
    alcohol: 'Alcohol hasta'
  };
  const chips = [...params.entries()].filter(([key]) => !['orden', 'pagina'].includes(key));
  const remove = (key, value) => {
    const next = new URLSearchParams(params);
    const values = next.getAll(key);
    next.delete(key);
    values.filter(v => v !== value).forEach(v => next.append(key, v));
    next.delete('pagina');
    change(next);
  };
  const chipLabel = (key, value) => key === 'promocion' ? 'Promoción' : key === 'marca' ? brands.find(b => String(b.id) === value)?.nombre || 'Marca' : key === 'estilo' ? styles.find(s => String(s.id) === value)?.nombre || 'Estilo' : `${labels[key] || key}: ${value}${key === 'alcohol' ? '%' : ''}`;
  const count = chips.filter(([key]) => key !== 'q').length;
  return <><main className="bv-catalog">
  <header className="bv-catalog-hero"><div className="bv-catalog-container"><span className="bv-eyebrow">{promocion ? 'Promoción' : 'Nuestra selección'}</span><h1>{promocion ? nombrePromo || (loading ? 'Cargando…' : 'Cervezas en promoción') : 'Buenas birras, sin vueltas.'}</h1>{!promocion && <p>Buscá por estilo, descubrí una marca y elegí tu próxima favorita.</p>}</div></header>
  <div className="bv-catalog-container bv-catalog-layout">
   <section className="bv-toolbar" aria-label="Buscar y ordenar cervezas">
    <div className="bv-search-row">
     <label className="bv-search"><Search size={20} aria-hidden="true" /><span className="visually-hidden">Buscar cerveza, marca, estilo o promoción</span><input type="search" placeholder="Cerveza, marca o promoción" value={params.get('q') || ''} onChange={e => update('q', e.target.value)} /></label>
     <label className="bv-sort"><span className="visually-hidden">Ordenar productos</span><select value={params.get('orden') || 'nombre'} onChange={e => update('orden', e.target.value)}><option value="nombre">Nombre A–Z</option><option value="precio-asc">Menor precio</option><option value="precio-desc">Mayor precio</option></select></label>
    </div>
    <History products={products} search={params.get('q') || ''} choose={q => update('q',q)} />
   </section>
   <aside className="bv-filter-panel" aria-label="Filtros del catálogo">
    <button type="button" className="bv-outline bv-filter-trigger" aria-controls="catalog-filters" aria-expanded={open} onClick={() => setOpen(!open)}>
     <Sliders size={18} aria-hidden="true" /> Filtrar{count > 0 ? ` (${count})` : ''}
     <ChevronDown size={18} aria-hidden="true" />
    </button>
    <div id="catalog-filters" className={open ? 'bv-filter-content is-open' : 'bv-filter-content'}>
     <div className="bv-filter-heading">
      <h2><Sliders size={20} aria-hidden="true" /> Afiná tu búsqueda</h2>
      <button type="button" className="bv-filter-clear" onClick={clearFilters}>Limpiar filtros</button>
     </div>
     <FilterOptions label="Estilo" options={styles} selected={params.getAll('estilo')} onToggle={id => toggle('estilo', id)} />
     <FilterOptions key={`marca-${resetVersion}`} label="Marca" options={brands} selected={params.getAll('marca')} onToggle={id => toggle('marca', id)} searchable />
     <PriceFilter key={`precio-${resetVersion}`} min={params.get('min') || ''} max={params.get('max') || ''} onCommit={setPriceRange} />
     <details className="bv-more-filters">
      <summary>Más filtros <span>Envase y alcohol</span><ChevronDown size={18} aria-hidden="true" /></summary>
      <label>Envase<select value={params.get('envase') || ''} onChange={e => update('envase', e.target.value)}><option value="">Todos</option>{packages.map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Alcohol máximo (%)<input type="number" min="0" max="100" step="any" value={params.get('alcohol') || ''} onChange={e => {
        if (e.target.validity.valid) update('alcohol', e.target.value);
      }} /></label>
     </details>
    </div>
   </aside>
   <section className="bv-catalog-results" aria-label="Resultados del catálogo">
    <div className="bv-results-summary">
     <div className="bv-active-filters">{chips.map(([key, value]) => <button type="button" key={`${key}-${value}`} onClick={() => remove(key, value)} aria-label={`Quitar ${chipLabel(key, value)}`}>{chipLabel(key, value)} <X size={14} aria-hidden="true" /></button>)}</div>
     <span className="bv-count" role="status">{loading ? 'Cargando…' : !error && `${filtered.length} ${filtered.length === 1 ? 'cerveza' : 'cervezas'}`}</span>
    </div>
   {loading ? <div className="bv-product-grid" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <article className="bv-product-card bv-card-esqueleto" key={i}><div className="bv-product-photo" /><div className="bv-product-body"><span /><span /><span /></div></article>)}</div> : error ? <div className="bv-message" role="alert"><p>{error}</p><button className="bv-primary" onClick={() => setAttempt(n => n + 1)}>Reintentar</button></div> : !filtered.length ? <div className="bv-message"><h2>No encontramos cervezas con esos filtros.</h2><button className="bv-outline" onClick={() => change(new URLSearchParams())}>Ver todas</button></div> : <>
    <div className="bv-product-grid">{filtered.slice((page - 1) * 12, page * 12).map((product, indice) => {
              const remaining = Math.max(0, disponible(product) - (cartItems.find(i => i.id === product.id)?.cantidad || 0));
              const target = `/productos/${product.id}`;
              return <article className="bv-product-card" key={product.id}>
      <Link className="bv-product-photo" to={target} state={{
                  catalogSearch: params.toString()
                }} aria-label={`Ver ${product.nombre}`}><ProductImage product={product} loading={indice < 4 ? 'eager' : 'lazy'} fetchPriority={indice === 0 ? 'high' : undefined} /></Link>
      <div className="bv-product-body"><span className="bv-brand">{product.marca?.nombre}</span><h2><Link to={target} state={{
                      catalogSearch: params.toString()
                    }}>{product.nombre}</Link></h2><p className="bv-meta">{[product.estilo?.nombre, product.capacidad].filter(Boolean).join(' · ')}</p><p className="bv-tasting">{product.graduacion != null ? `${product.graduacion}% alc.` : ''}{product.ibu != null ? ` · ${product.ibu} IBU` : ''}</p>
       <div className="bv-card-bottom"><PrecioProducto product={product} /><button className="bv-primary bv-cart-button" disabled={!remaining} aria-label={`Agregar ${product.nombre} al carrito`} data-tooltip={remaining ? 'Agregar una unidad' : disponible(product) ? 'Ya agregaste las unidades disponibles' : 'Sin stock'} onClick={() => addToCart({
                      ...product,
                      stock: disponible(product)
                    }, 1)}><ShoppingCart size={19} /></button></div>{!remaining && <small>{disponible(product) ? 'Máximo en tu carrito' : 'Sin stock'}</small>}
      </div></article>;
            })}</div>
    {pages > 1 && <nav className="bv-pagination" aria-label="Páginas del catálogo"><button className="bv-outline" disabled={page === 1} onClick={() => update('pagina', String(page - 1))}>Anterior</button><span>Página {page} de {pages}</span><button className="bv-outline" disabled={page === pages} onClick={() => update('pagina', String(page + 1))}>Siguiente</button></nav>}
   </>}
   </section>
  </div>
 </main><Footer /></>;
}

function FilterOptions({ label, options, selected, onToggle, searchable = false }) {
  const [query, setQuery] = useState('');
  const matches = options.filter(option => texto(option.nombre).includes(texto(query.trim())));

  return <fieldset className="bv-filter-group">
    <legend>{label}</legend>
    {searchable && <label className="bv-search">
      <Search size={17} aria-hidden="true" />
      <span className="visually-hidden">Buscar marca</span>
      <input type="search" placeholder="Buscar marca…" value={query} onChange={event => setQuery(event.target.value)} />
    </label>}
    <div className="bv-filter-options">
      {matches.map(({ id, nombre }) => <label key={id}>
        <input type="checkbox" checked={selected.includes(String(id))} onChange={() => onToggle(String(id))} />
        {nombre}
      </label>)}
      {query && !matches.length && <p>No hay marcas que coincidan.</p>}
    </div>
  </fieldset>;
}

function PriceFilter({ min, max, onCommit }) {
  const [draftMin, setDraftMin] = useState(min);
  const [draftMax, setDraftMax] = useState(max);
  const [error, setError] = useState('');

  useEffect(() => {
    setDraftMin(min);
    setDraftMax(max);
    setError('');
  }, [min, max]);

  const commit = form => {
    if (!form.checkValidity() || (draftMin && draftMax && Number(draftMin) > Number(draftMax))) {
      setError('Ingresá un rango válido. El mínimo no puede superar al máximo.');
      return;
    }

    setError('');
    if (draftMin !== min || draftMax !== max) onCommit(draftMin, draftMax);
  };

  return <form noValidate onSubmit={event => {
    event.preventDefault();
    commit(event.currentTarget);
  }} onKeyDown={event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commit(event.currentTarget);
    }
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) commit(event.currentTarget);
  }}>
    <fieldset className="bv-filter-group">
      <legend>Precio</legend>
      <div className="bv-price-range">
        <label><span className="visually-hidden">Desde $</span><input type="number" min="0" step="0.01" placeholder="Desde $" value={draftMin} onChange={event => setDraftMin(event.target.value)} aria-describedby={error ? 'bv-price-error' : undefined} /></label>
        <label><span className="visually-hidden">Hasta $</span><input type="number" min="0" step="0.01" placeholder="Hasta $" value={draftMax} onChange={event => setDraftMax(event.target.value)} aria-describedby={error ? 'bv-price-error' : undefined} /></label>
      </div>
      {error && <p className="bv-error" id="bv-price-error" role="alert">{error}</p>}
    </fieldset>
  </form>;
}
