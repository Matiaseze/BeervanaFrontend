// Webpack genera los enlaces de prefetch cuando carga este módulo.
// La función se exporta para declarar la dependencia sin ejecutar Tienda.
export const cargarTienda = () => import(/* webpackPrefetch: true */ './Tienda');
