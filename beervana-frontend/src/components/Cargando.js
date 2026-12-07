import React from 'react';
import './Cargando.css';

/* Lo que se ve mientras llega el archivo de JavaScript de una pantalla.
 *
 * No usa las clases de Bootstrap (spinner-border, visually-hidden) a propósito:
 * este componente también se dibuja antes de que Bootstrap exista, mientras se
 * carga la tienda, y ahí esas clases no tendrían ningún estilo detrás. */
export default function Cargando() {
  return (
    <div className="bv-cargando" role="status" aria-live="polite">
      <span className="bv-cargando-rueda" aria-hidden="true" />
      <span className="bv-cargando-texto">Cargando</span>
    </div>
  );
}
