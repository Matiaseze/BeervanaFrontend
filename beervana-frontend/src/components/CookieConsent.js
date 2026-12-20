import CookieIcon from './CookieIcon';
import React, { useState, useRef, useEffect } from 'react';
import { Lock, Layers, Bell, BarChart2, X } from 'react-feather';
import { Link, useLocation } from 'react-router-dom';
import {
  empty,
  useConsent,
  getConsent,
  saveConsent,
  EVENT,
} from '../utils/consent';
import './CookieConsent.css';
const all = { experience: true, alerts: true, analytics: true };
const options = [
  [
    'experience',
    Layers,
    'Catálogo',
    'Recordar filtros, orden, búsquedas y cervezas vistas por 30 días.',
  ],
  [
    'alerts',
    Bell,
    'Historial de avisos',
    'Ver novedades por 24 horas y recordar qué avisos ya viste. El permiso push es independiente.',
  ],
  [
    'analytics',
    BarChart2,
    'Análisis de tráfico',
    'Contar visitas al inicio, al catálogo y a las fichas de productos.',
  ],
];
export default function CookieConsent() {
  const choice = useConsent(),
    dialog = useRef(null),
    [draft, set] = useState(empty),
    [error, fail] = useState(false);
  const { pathname } = useLocation();
  const open = () => {
    set(getConsent() || empty);
    dialog.current.showModal();
  };
  useEffect(() => {
    const close = () => dialog.current?.close();
    window.addEventListener('bv-open-consent', open);
    window.addEventListener(EVENT, close);
    return () => {
      window.removeEventListener('bv-open-consent', open);
      window.removeEventListener(EVENT, close);
    };
  }, []);
  const save = (v) => fail(!saveConsent(v));
  return (
    <>
      {!choice && pathname !== '/politica-de-cookies' && (
        <aside
          className="bv-cookie-banner"
          aria-label="Preferencias de privacidad"
        >
          <CookieIcon className="bv-cookie-symbol" />
          <div className="bv-cookie-copy">
            <h2>Tu privacidad</h2>
            <p>Elegí si recordamos tus preferencias y contamos visitas.</p>
            <Link to="/politica-de-cookies">Política de cookies</Link>
          </div>
          <div className="bv-cookie-actions">
            <button onClick={() => save(empty)}>Rechazar</button>
            <button
              className="bv-cookie-outline"
              aria-haspopup="dialog"
              onClick={open}
            >
              Preferencias
            </button>
            <button onClick={() => save(all)}>Aceptar</button>
          </div>
        </aside>
      )}
      {error && (
        <aside role="status" className="bv-cookie-banner">
          <p>
            No se pudo guardar tu decisión. Solo usamos lo esencial en esta
            visita.
          </p>
          <button onClick={() => fail(false)}>Cerrar</button>
        </aside>
      )}
      <dialog
        ref={dialog}
        className="bv-cookie-dialog"
        aria-labelledby="privacy-title"
      >
        <header>
          <h2 id="privacy-title">Tus preferencias</h2>
          <button
            aria-label="Cerrar sin guardar"
            onClick={() => dialog.current.close()}
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="bv-cookie-row">
          <Lock aria-hidden="true" />
          <div>
            <strong>Esenciales</strong>
            <p>Tu sesión, el carrito y la elección de privacidad.</p>
          </div>
          <span>Siempre activas</span>
        </div>
        {options.map(([key, Icon, title, body]) => (
          <label key={key} className="bv-cookie-row">
            <Icon aria-hidden="true" />
            <span>
              <strong id={'name-' + key}>{title}</strong>
              <span id={'info-' + key}>{body}</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-labelledby={'name-' + key}
              aria-describedby={'info-' + key}
              checked={draft[key]}
              onChange={(e) => set({ ...draft, [key]: e.target.checked })}
            />
          </label>
        ))}
        <button className="bv-cookie-save" onClick={() => save(draft)}>
          Guardar preferencias
        </button>
      </dialog>
    </>
  );
}
