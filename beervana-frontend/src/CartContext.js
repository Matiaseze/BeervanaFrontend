import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { sincronizarCarrito, verCarrito, obtenerCostoEnvio } from './services/carrito';
import { crearPedido, listarPendientes } from './services/pedidos';
import api from './services/api';
import { precioVigente, disponible } from './utils/catalogo';
import { GUEST_CART, CART_OWNER, MERGE_PLAN, leerJSON, leerInvitado, aPayload, combinarCarritos } from './utils/carritoInvitado';
import { toast } from 'react-toastify';
const CartContext = createContext();
const desdeServidor = data => data.items.filter(i => i.cerveza).map(i => ({
  id:i.cerveza.id, nombre:i.cerveza.nombre, descripcion:i.cerveza.descripcion,
  imagen_url:i.cerveza.imagen, precio:precioVigente(i.cerveza), cantidad:i.cantidad, stock:disponible(i.cerveza),
}));

export const CartProvider = ({ children }) => {
  const [cartItems, renderItems] = useState(() => localStorage.getItem('token') ? [] : leerInvitado());
  const itemsRef = useRef(cartItems);
  const [avisoCarrito, setAvisoCarrito] = useState(null);
  const sesion = useRef(null);
  const listo = useRef(false);
  const ocupado = useRef(false);
  const [cartCargado, setCartCargado] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [errorCarrito, setErrorCarrito] = useState('');
  const errorRef = useRef('');
  const cargaFallida = useRef(false);
  const revision = useRef(null);
  const ultimoPersistido = useRef(null);
  const guardadoEnCurso = useRef(Promise.resolve());
  const temporizador = useRef(null);
  const inicioEnCurso = useRef(null);
  const reservaEnCurso = useRef(null);
  const [metodoEntrega, setMetodoEntrega] = useState('envio');
  const [costoEnvio, setCostoEnvio] = useState(null);
  const [pedidosPendientes, setPedidosPendientes] = useState([]);
  const consultaPedidos = useRef(0);

  const marcarError = useCallback(message => { errorRef.current = message; setErrorCarrito(message); }, []);
  const aplicarItems = useCallback((value, pendiente = true) => {
    const next = typeof value === 'function' ? value(itemsRef.current) : value;
    itemsRef.current = next;
    renderItems(next);
    if (sesion.current) {
      localStorage.setItem('cart', JSON.stringify(next));
      if (pendiente) localStorage.setItem(`beervana_cart_dirty_${sesion.current.owner}`, JSON.stringify({ items: next, revision: revision.current }));
    }
    else localStorage.setItem(GUEST_CART, JSON.stringify(next));
  }, []);
  const refrescarPedidoPendiente = useCallback(async () => {
    const consulta = ++consultaPedidos.current;
    const token = localStorage.getItem('token');
    if (!token) { setPedidosPendientes([]); return; }
    try {
      const res = await listarPendientes();
      if (consulta !== consultaPedidos.current || token !== localStorage.getItem('token')) return;
      // También funciona si el servidor anterior todavía devuelve el historial.
      const activos = res.data.filter(p => ['pendiente', 'confirmado'].includes(p.estado))
        .map(({ id, estado }) => ({ id, estado }));
      setPedidosPendientes(prev => prev.length === activos.length &&
        prev.every((p, i) => p.id === activos[i].id && p.estado === activos[i].estado)
        ? prev : activos);
    } catch (err) { console.error('No se pudieron consultar los pedidos:', err); }
  }, []);
  const escribirServidor = useCallback(async (items, base = revision.current) => {
    const identity = sesion.current;
    const key = `beervana_cart_dirty_${identity.owner}`;
    const payload = aPayload(items);
    try {
      const { data } = await sincronizarCarrito(payload, base);
      if (sesion.current !== identity) return false;
      revision.current = data.revision;
      ultimoPersistido.current = JSON.stringify(payload);
      const pendiente = leerJSON(key, null);
      if (Array.isArray(pendiente?.items) && JSON.stringify(aPayload(pendiente.items)) === ultimoPersistido.current) {
        localStorage.removeItem(key);
      } else if (Array.isArray(pendiente?.items) && pendiente.revision === base) {
        localStorage.setItem(key, JSON.stringify({ ...pendiente, revision: data.revision }));
      }
      return true;
    } catch (err) {
      if (err.response?.status !== 409 || sesion.current !== identity) throw err;
      const data = err.response.data;
      const actual = desdeServidor(data);
      revision.current = data.revision;
      ultimoPersistido.current = JSON.stringify(aPayload(actual));
      localStorage.removeItem(key);
      localStorage.removeItem(MERGE_PLAN);
      aplicarItems(actual, false);
      toast.info('Tu carrito cambió en otro dispositivo. Cargamos la versión actual. Revisala antes de volver a aplicar tu cambio.');
      return false;
    }
  }, [aplicarItems]);

  // Un plan persistido permite repetir el mismo reemplazo si el servidor guardó
  // pero se perdió la respuesta. Nunca vuelve a sumar el invitado en ese caso.
  const iniciarSesionCarrito = useCallback((token, userId) => {
    if (inicioEnCurso.current) return inicioEnCurso.current;
    ocupado.current = true; listo.current = false;
    setSincronizando(true); setCartCargado(false); marcarError('');
    clearTimeout(temporizador.current);
    const invitado = leerInvitado();
    const owner = String(userId ?? localStorage.getItem(CART_OWNER) ?? 'sesion');
    localStorage.setItem(GUEST_CART, JSON.stringify(invitado));
    localStorage.setItem(CART_OWNER, owner);
    localStorage.setItem('token', token);
    sesion.current = { token, owner };
    inicioEnCurso.current = (async () => {
      try {
        await guardadoEnCurso.current;
        const plan = leerJSON(MERGE_PLAN, null);
        if (plan && plan.owner !== owner) throw new Error('Ingresá con la cuenta anterior para terminar de guardar el carrito pendiente.');
        const response = await verCarrito();
        if (!response.data.revision) throw new Error('El servidor no devolvió la revisión del carrito.');
        revision.current = response.data.revision;
        let items = desdeServidor(response.data);
        let dirty = leerJSON(`beervana_cart_dirty_${owner}`, null);
        if (Array.isArray(dirty)) {
          // Las copias de la versión anterior no tienen una revisión comprobable.
          toast.info('Hay cambios locales de una versión anterior del carrito. Revisá el carrito de tu cuenta antes de volver a aplicarlos.');
          dirty = null;
        }
        if (plan && !plan.revision) {
          if (JSON.stringify(aPayload(plan.items)) === JSON.stringify(aPayload(items))) {
            localStorage.setItem(GUEST_CART, '[]');
          }
          localStorage.removeItem(MERGE_PLAN);
          toast.info('Encontramos una combinación pendiente de una versión anterior. Revisá el carrito de tu cuenta.');
          aplicarItems(items, false);
          ultimoPersistido.current = JSON.stringify(aPayload(items));
          cargaFallida.current = false;
          return true;
        }
        if (plan || invitado.length || dirty) {
          const { data: catalogo } = await api.get('/cervezas');
          const combinado = combinarCarritos(plan ? plan.items : dirty ? dirty.items : items, plan ? [] : invitado, catalogo);
          items = combinado.items;
          const base = plan?.revision ?? dirty?.revision ?? revision.current;
          localStorage.setItem(MERGE_PLAN, JSON.stringify({ owner, items, revision: base, invitado: plan?.invitado ?? invitado }));
          if (!await escribirServidor(items, base)) {
            throw new Error('Tu carrito cambió en otro dispositivo. Reintentá para recuperar y combinar los productos locales.');
          }
          localStorage.removeItem(MERGE_PLAN);
          localStorage.setItem(GUEST_CART, '[]');
          if (combinado.ajustado) toast.info('Ajustamos las cantidades a la disponibilidad actual. Revisá tu carrito.');
        } else ultimoPersistido.current = JSON.stringify(aPayload(items));
        aplicarItems(items, false);
        cargaFallida.current = false;
        return true;
      } catch (err) {
        cargaFallida.current = true;
        marcarError(err.message?.startsWith('Ingresá con') ? err.message : 'No pudimos sincronizar tu carrito. Los productos locales siguen guardados. Reintentá antes de continuar.');
        return false;
      } finally {
        ocupado.current = false; listo.current = true;
        setCartCargado(true); setSincronizando(false); inicioEnCurso.current = null;
      }
    })();
    return inicioEnCurso.current;
  }, [aplicarItems, escribirServidor, marcarError]);

  useEffect(() => {
    obtenerCostoEnvio().then(res => setCostoEnvio(Number(res.data.costo_envio))).catch(() => {});
    const token = localStorage.getItem('token');
    if (token) iniciarSesionCarrito(token, localStorage.getItem(CART_OWNER));
    else {
      aplicarItems(leerInvitado()); listo.current = true; setCartCargado(true);
      if (localStorage.getItem(MERGE_PLAN)) marcarError('Hay un carrito pendiente de sincronizar. Iniciá sesión con la misma cuenta para recuperarlo.');
    }
    return () => clearTimeout(temporizador.current);
  }, [iniciarSesionCarrito, aplicarItems, marcarError]);

  useEffect(() => {
    if (!listo.current || ocupado.current || errorRef.current || !sesion.current) return;
    const identity = sesion.current;
    if (localStorage.getItem('token') !== identity.token) return;
    if (JSON.stringify(aPayload(cartItems)) === ultimoPersistido.current) return;
    temporizador.current = setTimeout(() => {
      guardadoEnCurso.current = guardadoEnCurso.current.then(async () => {
        if (sesion.current !== identity || localStorage.getItem('token') !== identity.token) return;
        if (errorRef.current) return;
        const actuales = itemsRef.current;
        if (JSON.stringify(aPayload(actuales)) === ultimoPersistido.current) return;
        try { await escribirServidor(actuales); }
        catch { marcarError('No pudimos guardar el carrito. Conservamos la copia local; reintentá para continuar.'); }
      });
    }, 400);
    return () => clearTimeout(temporizador.current);
  }, [cartItems, sincronizando, escribirServidor, marcarError]);

  useEffect(() => {
    if (!cartCargado) return;
    let consultando = false;
    let activo = true;
    const refrescar = async () => {
      const identity = sesion.current;
      const antes = itemsRef.current;
      const base = revision.current;
      if (document.hidden || consultando || !identity || ocupado.current || errorRef.current ||
          JSON.stringify(aPayload(antes)) !== ultimoPersistido.current) return;
      consultando = true;
      try {
        const { data } = await verCarrito();
        if (!activo || sesion.current !== identity || localStorage.getItem('token') !== identity.token ||
            itemsRef.current !== antes || revision.current !== base || ocupado.current ||
            errorRef.current || data.revision === base) return;
        const actual = desdeServidor(data);
        revision.current = data.revision;
        ultimoPersistido.current = JSON.stringify(aPayload(actual));
        aplicarItems(actual, false);
      } catch {
        // Un fallo transitorio se vuelve a consultar en el próximo intervalo.
      } finally {
        consultando = false;
      }
    };
    const intervalo = window.setInterval(refrescar, 5000);
    document.addEventListener('visibilitychange', refrescar);
    window.addEventListener('online', refrescar);
    return () => {
      activo = false;
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', refrescar);
      window.removeEventListener('online', refrescar);
    };
  }, [cartCargado, aplicarItems]);

  const bloqueado = !cartCargado || sincronizando || !!errorCarrito;
  const setCartItems = value => { if (!bloqueado) aplicarItems(value); };
  const addToCart = useCallback((producto, cantidad = 1) => {
    if (bloqueado) { toast.info('Esperá a que termine de cargar o sincronizar tu carrito.'); return; }
    const id = Number(producto.id);
    const anterior = itemsRef.current.find(p => p.id === id);
    const total = (anterior?.cantidad || 0) + Number(cantidad);
    const stock = disponible(producto);
    if (!Number.isInteger(total) || total < 1 || total > stock) { toast.error('No hay suficiente stock disponible'); return; }
    const item = {id, nombre:producto.nombre, descripcion:producto.descripcion, imagen_url:producto.imagen_url ?? producto.imagen, precio:precioVigente(producto), cantidad:total, stock};
    aplicarItems(anterior ? itemsRef.current.map(p => p.id === id ? item : p) : [...itemsRef.current,item]);
    setAvisoCarrito({ nombre: item.nombre, cantidad: total });
    return true;
  }, [bloqueado, aplicarItems]);
  const removeFromCart = id => { if (!bloqueado) aplicarItems(itemsRef.current.filter(p => p.id !== id)); };
  const refrescarPreciosCarrito = useCallback(async items => {
    const responses = await Promise.all(items.map(p => api.get(`/cervezas/${p.id}`)));
    const products = new Map(responses.map(res => [Number(res.data.id),res.data]));
    const actualizar = p => products.has(p.id) ? {...p,precio:precioVigente(products.get(p.id)),stock:disponible(products.get(p.id))} : p;
    aplicarItems(itemsRef.current.map(actualizar), false);
    return items.map(actualizar);
  }, [aplicarItems]);
  const reintentarCarrito = async () => {
    if (cargaFallida.current || localStorage.getItem(MERGE_PLAN) || leerInvitado().length) return iniciarSesionCarrito(localStorage.getItem('token'), localStorage.getItem(CART_OWNER));
    setSincronizando(true); ocupado.current = true; clearTimeout(temporizador.current);
    try {
      await guardadoEnCurso.current;
      const guardado = await escribirServidor(itemsRef.current);
      marcarError('');
      return guardado;
    }
    catch { marcarError('Todavía no pudimos guardar el carrito. Volvé a intentarlo.'); return false; }
    finally { ocupado.current = false; setSincronizando(false); }
  };
  const clearCart = async () => {
    if (bloqueado) return;
    clearTimeout(temporizador.current);
    aplicarItems([]);
    if (sesion.current) {
      try { await guardadoEnCurso.current; await escribirServidor([]); }
      catch { marcarError('No pudimos confirmar el vaciado del carrito. Reintentá la sincronización.'); }
    }
  };
  const guardarAntesDeSalir = async () => {
    clearTimeout(temporizador.current);
    if (inicioEnCurso.current) await inicioEnCurso.current;
    if (cargaFallida.current) return; // El invitado/plan sigue intacto para otro intento.
    await guardadoEnCurso.current;
    if (reservaEnCurso.current) await reservaEnCurso.current;
    if (errorRef.current) throw new Error('Primero reintentá la sincronización del carrito.');

    const items = itemsRef.current;
    if (sesion.current && JSON.stringify(aPayload(items)) !== ultimoPersistido.current) {
      await escribirServidor(items);
    }
  };
  const clearCartLocal = () => {
    setAvisoCarrito(null);
    clearTimeout(temporizador.current);
    sesion.current = null; revision.current = null; ++consultaPedidos.current;
    setPedidosPendientes([]); marcarError(''); ultimoPersistido.current = null;
    localStorage.removeItem('cart'); localStorage.removeItem(CART_OWNER);
    aplicarItems(leerInvitado());
    if (localStorage.getItem(MERGE_PLAN)) marcarError('Hay un carrito pendiente de sincronizar. Iniciá sesión con la misma cuenta para recuperarlo.');
  };
  const crearPedidoDelCarrito = medioPago => {
    if (!localStorage.getItem('token') || !sesion.current) return Promise.reject(new Error('Iniciá sesión para hacer el pedido.'));
    if (reservaEnCurso.current) return reservaEnCurso.current;
    if (bloqueado) return Promise.reject(new Error('Primero sincronizá el carrito.'));
    clearTimeout(temporizador.current); ocupado.current = true; setSincronizando(true);
    const items = itemsRef.current;
    reservaEnCurso.current = (async () => {
      await guardadoEnCurso.current;
      if (errorRef.current) throw new Error('Primero reintentá el guardado del carrito.');
      const {data} = await crearPedido(items, metodoEntrega, medioPago);
      ++consultaPedidos.current;
      setPedidosPendientes(prev => [data.pedido,...prev.filter(p => p.codigo !== data.pedido.codigo)]);
      aplicarItems([]); ultimoPersistido.current = '[]';
      try {
        if (!await escribirServidor([])) toast.info('Tu pedido quedó reservado y se conservó el carrito actualizado del otro dispositivo.');
      }
      catch { marcarError('El pedido está reservado, pero falta limpiar el carrito guardado. Reintentá la sincronización antes de otra compra.'); }
      return data;
    })().finally(() => {reservaEnCurso.current = null; ocupado.current = false; setSincronizando(false);});
    return reservaEnCurso.current;
  };
  const fetchCart = useCallback(async () => {
    if (!localStorage.getItem('token')) return null;
    return iniciarSesionCarrito(localStorage.getItem('token'), localStorage.getItem(CART_OWNER));
  }, [iniciarSesionCarrito]);
  return <CartContext.Provider value={{cartItems,avisoCarrito,cartCargado,metodoEntrega,setMetodoEntrega,costoEnvio,setCartItems,addToCart,removeFromCart,clearCart,clearCartLocal,crearPedidoDelCarrito,pedidoPendiente:pedidosPendientes[0]??null,pedidosPendientes,refrescarPedidoPendiente,fetchCart,refrescarPreciosCarrito,iniciarSesionCarrito,reintentarCarrito,guardarAntesDeSalir,sincronizando,errorCarrito,carritoBloqueado:bloqueado,syncCartWithBackend:guardarAntesDeSalir}}>{children}</CartContext.Provider>;
};
export const useCart = () => useContext(CartContext);
