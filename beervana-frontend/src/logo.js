/* El logo vive en public/ y no en src/assets.
 *
 * Es el elemento LCP: la imagen más grande de la primera pantalla, la del
 * aviso de edad. Importado desde src/, webpack le pone un hash al nombre y ese
 * hash recién se conoce al compilar, así que no se lo puede nombrar en
 * index.html. Resultado: el navegador se enteraba de que la imagen existía
 * recién después de bajar y ejecutar todo el JavaScript.
 *
 * Desde public/ el nombre es fijo, y entonces index.html lo puede precargar
 * con fetchpriority="high" antes de que el JavaScript siquiera llegue. */
const logo = `${process.env.PUBLIC_URL}/logo-bv.webp`;

export default logo;
