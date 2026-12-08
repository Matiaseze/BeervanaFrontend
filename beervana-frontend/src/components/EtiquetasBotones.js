import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './EtiquetasBotones.css';

const controles = 'button, a[href], summary, [role="button"], input[type="button"], input[type="submit"], input[type="reset"]';

function etiqueta(control) {
  if (control.dataset.tooltip) return control.dataset.tooltip;
  if (control.classList.contains('Toastify__close-button')) return 'Cerrar aviso';
  const ids = control.getAttribute('aria-labelledby');
  const nombre = ids?.trim().split(/\s+/).map(id => document.getElementById(id)?.textContent).join(' ').trim()
    || control.getAttribute('aria-label') || control.title;
  if (nombre) return nombre;
  if (control instanceof HTMLInputElement) return control.value;

  const copia = control.cloneNode(true);
  copia.querySelectorAll('[aria-hidden="true"], svg, .bv-pending-count').forEach(el => el.remove());
  return copia.textContent.replace(/\s+/g, ' ').trim()
    || copia.querySelector('img[alt]')?.alt;
}

function buscarControl(target) {
  return target instanceof Element ? target.closest(controles) : null;
}

export default function EtiquetasBotones() {
  const [aviso, setAviso] = useState(null);
  const globo = useRef(null);

  useEffect(() => {
    let controlActual = null;
    let timer;
    const ocultar = () => {
      window.clearTimeout(timer);
      controlActual = null;
      setAviso(null);
    };

    const activar = (control, demora) => {
      if (!control || control === controlActual) return;
      ocultar();
      // Un título nativo ya muestra la etiqueta en ese control.
      if (control.title || control.dataset.tooltip === 'off') return;
      controlActual = control;
      timer = window.setTimeout(() => {
        const texto = etiqueta(control);
        if (control.isConnected && texto) setAviso({ control, texto });
      }, demora);
    };

    const entrar = event => {
      if (event.pointerType === 'touch') return;
      activar(buscarControl(event.target), 350);
    };

    const salir = event => {
      if (controlActual === buscarControl(event.target) && controlActual !== buscarControl(event.relatedTarget)) {
        ocultar();
      }
    };

    const enfocar = event => {
      const control = buscarControl(event.target);
      if (control?.matches(':focus-visible')) activar(control, 0);
    };

    const escape = event => {
      if (event.key === 'Escape') ocultar();
    };

    document.addEventListener('pointerover', entrar, true);
    document.addEventListener('pointerout', salir, true);
    document.addEventListener('focusin', enfocar);
    document.addEventListener('focusout', salir);
    document.addEventListener('pointerdown', ocultar, true);
    document.addEventListener('keydown', escape);
    window.addEventListener('scroll', ocultar, true);
    window.addEventListener('resize', ocultar);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerover', entrar, true);
      document.removeEventListener('pointerout', salir, true);
      document.removeEventListener('focusin', enfocar);
      document.removeEventListener('focusout', salir);
      document.removeEventListener('pointerdown', ocultar, true);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('scroll', ocultar, true);
      window.removeEventListener('resize', ocultar);
    };
  }, []);

  useLayoutEffect(() => {
    if (!aviso || !globo.current) return;
    const rect = aviso.control.getBoundingClientRect();
    const { offsetWidth: ancho, offsetHeight: alto } = globo.current;
    const izquierda = Math.max(8, Math.min(rect.left + (rect.width - ancho) / 2, window.innerWidth - ancho - 8));
    const arriba = rect.top - alto - 7;
    globo.current.style.left = `${izquierda}px`;
    globo.current.style.top = `${arriba >= 8 ? arriba : rect.bottom + 7}px`;
  }, [aviso]);

  return aviso && createPortal(
    <span className="bv-etiqueta-boton" ref={globo} aria-hidden="true">{aviso.texto}</span>,
    document.body
  );
}
