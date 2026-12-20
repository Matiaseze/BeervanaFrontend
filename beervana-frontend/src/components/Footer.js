import React from 'react';
import './Footer.css';
import './Navigation.css';
import { Link } from 'react-router-dom';
import logo from '../logo';
import redes from './iconosRedes';

function Footer() {
  return (
    <footer className="footer-custom">
      <img src={logo} alt="Beervana Logo" width="206" height="80" loading="lazy" decoding="async" className="footer-logo" />
      
      <div className="social-icons">
        {redes.map(({ nombre, url, viewBox, path }) => (
          <a key={nombre} href={url} target="_blank" rel="noopener noreferrer" aria-label={nombre}>
            <svg viewBox={viewBox || "0 0 24 24"} aria-hidden="true">
              <path d={path} />
            </svg>
          </a>
        ))}
      </div>

      <div className="footer-links">
        <Link to="/terminos-y-condiciones">Términos y Condiciones</Link>
        <a href="https://www.privacypolicies.com/live/840b84b9-7fda-428b-b041-0e45ce994df9" target="_blank" rel="noreferrer">Política de Privacidad</a>
        <Link to="/politica-de-cookies">Política de cookies</Link>
        <Link to="/sobre-nosotros">Información oficial de la compañía</Link>
      </div>

      <p className="footer-warning">
        Beber con moderación. Prohibida su venta a menores de 18 años. No comparta el contenido con menores.
      </p>
      
      <small>© {new Date().getFullYear()} Beervana - Todos los derechos reservados</small>
    </footer>
  );
}

export default Footer;