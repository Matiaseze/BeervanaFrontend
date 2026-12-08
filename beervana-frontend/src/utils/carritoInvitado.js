import { disponible, precioVigente } from './catalogo';
export const GUEST_CART = 'beervana_guest_cart';
export const CART_OWNER = 'beervana_cart_owner';
export const MERGE_PLAN = 'beervana_cart_merge';
export const leerJSON = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
export const itemsValidos = items => Array.isArray(items) ? items.filter(p => Number.isInteger(Number(p.id)) && Number(p.id) > 0 && Number.isInteger(Number(p.cantidad)) && Number(p.cantidad) > 0).map(p => ({...p,id:Number(p.id),cantidad:Number(p.cantidad)})) : [];
export const leerInvitado = () => {
  const nuevo = localStorage.getItem(GUEST_CART);
  // Compatibilidad con el carrito invitado de la versión anterior.
  return itemsValidos(nuevo !== null ? leerJSON(GUEST_CART, []) : !localStorage.getItem(CART_OWNER) && !localStorage.getItem('token') ? leerJSON('cart', []) : []);
};
export const aPayload = items => items.map(p => ({cerveza_id:p.id,cantidad:p.cantidad}));
export function combinarCarritos(cuenta, invitado, catalogo) {
  const cantidades = new Map();
  for (const p of [...itemsValidos(cuenta), ...itemsValidos(invitado)]) cantidades.set(p.id, (cantidades.get(p.id) || 0) + p.cantidad);
  const productos = new Map(catalogo.map(p => [Number(p.id), p]));
  let ajustado = false;
  const items = [];
  for (const [id, solicitada] of cantidades) {
    const p = productos.get(id);
    const cantidad = p ? Math.min(solicitada, disponible(p)) : 0;
    if (cantidad !== solicitada) ajustado = true;
    if (cantidad) items.push({id, cantidad, nombre:p.nombre, descripcion:p.descripcion, imagen_url:p.imagen, precio:precioVigente(p), stock:disponible(p)});
  }
  return {items, ajustado};
}
