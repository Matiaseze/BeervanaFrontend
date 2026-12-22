import React, { useEffect, useRef, useState } from 'react';
import logo from '../logo';
import './AgeGate.css';

const STORAGE_KEY = 'beervana_age_confirmed';

function hasConfirmedAge() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === 'yes';
  } catch {
    return false;
  }
}

function leaveStore() {
  const openGoogle = () => window.location.replace('https://www.google.com/');
  if (window.history.length <= 1) {
    openGoogle();
    return;
  }

  // El historial también puede contener entradas hacia adelante.
  const fallback = window.setTimeout(() => {
    stopFallback();
    openGoogle();
  }, 1500);

  function stopFallback() {
    window.clearTimeout(fallback);
    window.removeEventListener('pagehide', stopFallback);
    window.removeEventListener('popstate', stopFallback);
  }

  window.addEventListener('pagehide', stopFallback);
  window.addEventListener('popstate', stopFallback);
  window.history.back();
}

export default function AgeGate({ children }) {
  const [confirmed, setConfirmed] = useState(hasConfirmedAge);
  const [denied, setDenied] = useState(false);
  const heading = useRef(null);

  useEffect(() => {
    if (!confirmed) heading.current?.focus();
  }, [confirmed, denied]);

  useEffect(() => {
    if (confirmed || denied) return;
    // La tienda todavía no se ejecuta. Si la precarga falla se carga al confirmar.
    import('../precargaTienda').catch(() => {});
  }, [confirmed, denied]);

  function confirmAge() {
    try {
      sessionStorage.setItem(STORAGE_KEY, 'yes');
    } catch {
      // La confirmación sigue disponible mientras esta página esté abierta.
    }
    setConfirmed(true);
  }

  if (confirmed) return children;

  if (denied) {
    return (
      <main className="bv-age-denied" aria-labelledby="bv-age-title">
        <div className="bv-age-spill" aria-hidden="true">
          <div className="bv-age-lemonade">
            <span className="bv-age-straw" />
            <span className="bv-age-glass">
              <span className="bv-age-bubble" />
              <span className="bv-age-bubble" />
            </span>
            <span className="bv-age-lemon" />
          </div>
        </div>
        <div className="bv-age-denied-content">
          <h1 id="bv-age-title" ref={heading} tabIndex={-1}>¡Hoy solo toca limonada!</h1>
          <p>Para entrar a Beervana tenés que tener 18 años o más.</p>
          <button type="button" onClick={leaveStore}>Salir</button>
        </div>
      </main>
    );
  }

  return (
    <main className="bv-age-gate" aria-labelledby="bv-age-title">
      <div className="bv-age-card">
        <img className="bv-age-logo" src={logo} alt="Beervana" width="210" height="85" fetchPriority="high" />
        <h1 id="bv-age-title" ref={heading} tabIndex={-1}>¿Tenés 18 años o más?</h1>
        <p>Confirmá tu edad para entrar a la tienda.</p>
        <div className="bv-age-actions">
          <button type="button" className="bv-age-primary" data-tooltip="Confirmar que tengo 18 años o más" onClick={confirmAge}>Sí</button>
          <button type="button" className="bv-age-secondary" data-tooltip="Indicar que soy menor de 18 años" onClick={() => setDenied(true)}>No</button>
        </div>
      </div>
    </main>
  );
}
