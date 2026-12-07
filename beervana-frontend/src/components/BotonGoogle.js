import React, { useEffect, useRef, useState } from 'react';
import { CLIENT_ID, cargarGoogle } from '../services/google';

const ANCHO_MINIMO = 200;
const ANCHO_MAXIMO = 400;

/**
 * Botón oficial "Continuar con Google". Google lo dibuja dentro del div, así
 * que no se le puede dar estilo desde acá.
 *
 * onCredential recibe el ID token que devuelve Google.
 */
export default function BotonGoogle({ onCredential, deshabilitado = false }) {
  const contenedor = useRef(null);
  const manejador = useRef(onCredential);
  const [error, setError] = useState('');

  manejador.current = onCredential;

  useEffect(() => {
    if (!CLIENT_ID) return undefined;

    let vivo = true;

    cargarGoogle()
      .then((google) => {
        if (!vivo || !contenedor.current) return;

        google.initialize({
          client_id: CLIENT_ID,
          callback: ({ credential }) => manejador.current?.(credential),
        });

        const disponible = contenedor.current.clientWidth || ANCHO_MAXIMO;

        google.renderButton(contenedor.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'center',
          locale: 'es',
          width: Math.min(Math.max(disponible, ANCHO_MINIMO), ANCHO_MAXIMO),
        });
      })
      .catch(() => {
        if (vivo) setError('No pudimos cargar el ingreso con Google.');
      });

    return () => {
      vivo = false;
    };
  }, []);

  if (!CLIENT_ID) return null;

  return (
    <div className="bv-google">
      <div
        ref={contenedor}
        className="bv-google-boton"
        aria-hidden={deshabilitado}
        style={deshabilitado ? { opacity: 0.5, pointerEvents: 'none' } : undefined}
      />

      {error && <small className="bv-field-error">{error}</small>}

      <div className="bv-google-separador">
        <span>o</span>
      </div>
    </div>
  );
}
