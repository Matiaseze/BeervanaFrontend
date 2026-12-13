export const precioVigente = product => Number(
  product.oferta_hasta && Date.parse(product.oferta_hasta) <= Date.now()
    ? product.precio
    : product.precio_final ?? product.precio
);
export const texto = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const precio = value => new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2
}).format(Number(value));
export const disponible = product => Math.max(0, Math.floor(Number(product.disponible ?? product.stock) || 0));
export const opciones = (products, key) => [...new Map(products.filter(p => p[key]?.id != null).map(p => [String(p[key].id), p[key]])).values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
export function filtrar(products, params) {
  const query = texto(params.get('q')).trim();
  const brands = params.getAll('marca');
  const styles = params.getAll('estilo');
  const min = params.get('min');
  const max = params.get('max');
  const envase = params.get('envase');
  const alcohol = params.get('alcohol');
  const promocion = params.get('promocion');
  const result = products.filter(p => (!promocion || (p.oferta_activa && precioVigente(p) < Number(p.precio) && String(p.promocion_id) === promocion)) && (!query || texto([p.nombre, p.marca?.nombre, p.estilo?.nombre].join(' ')).includes(query)) && (!brands.length || brands.includes(String(p.marca_id ?? p.marca?.id))) && (!styles.length || styles.includes(String(p.estilo_id ?? p.estilo?.id))) && (!min || precioVigente(p) >= Number(min)) && (!max || precioVigente(p) <= Number(max)) && (!envase || p.tipo_envase === envase) && (!alcohol || Number(p.graduacion) <= Number(alcohol)));
  return result.sort((a, b) => {
    if (params.get('orden') === 'precio-asc') return precioVigente(a) - precioVigente(b) || a.nombre.localeCompare(b.nombre, 'es');
    if (params.get('orden') === 'precio-desc') return precioVigente(b) - precioVigente(a) || a.nombre.localeCompare(b.nombre, 'es');
    return a.nombre.localeCompare(b.nombre, 'es');
  });
}
