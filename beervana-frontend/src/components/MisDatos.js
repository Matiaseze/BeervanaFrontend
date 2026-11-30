import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import api from '../services/api';
import Footer from './Footer';
import './MisDatos.css';

export default function MisDatos() {
  const { user } = useAuth();
  const [resultado, setResultado] = useState(null);
  const [intento, setIntento] = useState(0);
  const actual = resultado?.sesion === user && resultado.intento === intento ? resultado : null;

  useEffect(() => {
    const solicitud = new AbortController();
    api.get('/mis-datos', { signal: solicitud.signal, timeout: 10000 })
      .then(({ data }) => {
        if (!solicitud.signal.aborted) setResultado({ sesion: user, intento, datos: data });
      })
      .catch(() => {
        if (!solicitud.signal.aborted) setResultado({ sesion: user, intento, error: true });
      });

    return () => solicitud.abort();
  }, [intento, user]);

  return (
    <>
      <main className="bv-mis-datos">
        <section aria-labelledby="bv-mis-datos-titulo">
          <h1 id="bv-mis-datos-titulo">Mis datos</h1>
          {!actual && <p role="status">Cargando tus datos…</p>}
          {actual?.error && (
            <>
              <p role="alert">No pudimos cargar tus datos.</p>
              <button type="button" className="btn btn-outline-dark" onClick={() => setIntento(n => n + 1)}>
                Reintentar
              </button>
            </>
          )}
          {actual?.datos && (
            <dl>
              <div><dt>Nombre</dt><dd>{actual.datos.name || 'Sin cargar'}</dd></div>
              <div><dt>Correo electrónico</dt><dd>{actual.datos.email || 'Sin cargar'}</dd></div>
            </dl>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
