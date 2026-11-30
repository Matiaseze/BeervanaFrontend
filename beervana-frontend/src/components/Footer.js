import React from 'react';
import './Footer.css';
import './Navigation.css';
import { Link } from 'react-router-dom';
import logo from '../assets/ber1.webp'; 

function Footer() {
  return (
    <footer className="footer-custom">
      <img src={logo} alt="Beervana Logo" width="206" height="80" loading="lazy" decoding="async" className="footer-logo" />
      
      <div className="social-icons">
        <a aria-label="Facebook" href="https://facebook.com" target="_blank" rel="noopener noreferrer">
          <i className="fab fa-facebook-f"></i>
        </a>
        <a aria-label="Instagram" href="https://instagram.com" target="_blank" rel="noopener noreferrer">
          <i className="fab fa-instagram"></i>
        </a>
        <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X" >
          <svg className="social-icon-x" viewBox="0 0 24 24" aria-hidden="true" >
            <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933Zm-1.29 19.492h2.039L6.487 3.24H4.3l13.31 17.405Z" />
          </svg>
        </a>
        <a aria-label="Youtube" href="https://youtube.com" target="_blank" rel="noopener noreferrer">
          <i className="fab fa-youtube"></i>
        </a>
        <a aria-label="Tiktok" href="https://tiktok.com" target="_blank" rel="noopener noreferrer">
          <i className="fab fa-tiktok"></i>
        </a>
      </div>

      <div className="footer-links">
        <Link to="/terminos-y-condiciones">Términos y Condiciones</Link>
        <a href="https://www.privacypolicies.com/live/840b84b9-7fda-428b-b041-0e45ce994df9" target="_blank" rel="noreferrer">Política de Privacidad</a>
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