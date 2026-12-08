const URL_SCRIPT = 'https://accounts.google.com/gsi/client';

export const CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || '';

let pendiente = null;

/**
 * Carga el script de Google Identity Services una sola vez por pestaña y
 * devuelve window.google.accounts.id.
 */
export const cargarGoogle = () => {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  if (pendiente) return pendiente;

  pendiente = new Promise((resolve, reject) => {
    const existente = document.querySelector(`script[src="${URL_SCRIPT}"]`);
    const script = existente || document.createElement('script');

    script.addEventListener('load', () => {
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else reject(new Error('El script de Google cargó sin la API esperada.'));
    });

    script.addEventListener('error', () => {
      pendiente = null;
      reject(new Error('No se pudo cargar el script de Google.'));
    });

    if (!existente) {
      script.src = URL_SCRIPT;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });

  return pendiente;
};
