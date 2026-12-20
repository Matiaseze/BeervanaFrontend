import { useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { allowed, useConsent } from '../utils/consent';
export default function Traffic() {
  const { pathname } = useLocation(),
    last = useRef(null);
  const enabled = useConsent()?.analytics;
  useEffect(() => {
    const page =
      pathname === '/'
        ? 'inicio'
        : pathname === '/productos'
          ? 'catalogo'
          : /^\/productos\/\d+$/.test(pathname)
            ? 'ficha'
            : null;
    if (!page) {
      last.current = null;
      return;
    }
    if (!enabled || last.current === pathname) return;
    const timer = setTimeout(() => {
      if (!allowed('analytics')) return;
      last.current = pathname;
      const base =
        process.env.REACT_APP_API_URL || 'http://localhost:8000/my_api';
      fetch(base.replace(/\/$/, '') + '/trafico', {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        body: new URLSearchParams({ pagina: page, consentimiento: '1' }),
      }).catch(() => {});
    }, 800);
    return () => clearTimeout(timer);
  }, [pathname, enabled]);
  return null;
}
