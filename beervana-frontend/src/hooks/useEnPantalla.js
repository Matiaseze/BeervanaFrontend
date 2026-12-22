import { useEffect, useRef, useState } from 'react';

// Solo controla la reproducción automática. Los controles siguen disponibles.
export default function useEnPantalla() {
  const elemento = useRef(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const nodo = elemento.current;
    if (!nodo || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(nodo);
    return () => observer.disconnect();
  }, []);
  return [elemento, visible];
}
