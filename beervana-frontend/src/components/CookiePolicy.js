import { useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart2, Bell, Database, Info, Lock, ShoppingBag, Sliders } from 'react-feather';
import CookieIcon from './CookieIcon';
import Footer from './Footer';
import './CookiePolicy.css';

function PolicyRow({ icon: Icon, title, children, optional = false }) {
  const Heading = optional ? 'h3' : 'h2';
  return (
    <div className="policy-row">
      <span className="policy-icon"><Icon aria-hidden="true" /></span>
      <div>
        <Heading>{title}</Heading>
        <p>{children}</p>
      </div>
    </div>
  );
}

export default function CookiePolicy() {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <>
      <main className="bv-policy">
        <div className="policy-wrap">
          <Link className="policy-back" to="/"><ArrowLeft size={18} aria-hidden="true" /> Volver a la tienda</Link>
          <div className="policy-hero">
            <div>
              <h1>Cookies y almacenamiento</h1>
              <p>Una cookie es un dato que el navegador puede enviar al servidor. Beervana también guarda información en el navegador para que puedas volver a tu carrito y elegir qué recordar en este dispositivo.</p>
              <button type="button" aria-haspopup="dialog"
                onClick={() => window.dispatchEvent(new Event('bv-open-consent'))}>
                <Sliders size={21} aria-hidden="true" /> Configurar cookies
              </button>
            </div>
            <CookieIcon className="policy-cookie" />
          </div>
          <div className="policy-body">
            <PolicyRow icon={Lock} title={<>Lo esencial <span>Siempre activo</span></>}>
              La sesión y la sincronización del carrito usan almacenamiento local. Conservamos la confirmación de edad y el regreso al carrito durante la sesión de la pestaña. Guardamos tu elección de privacidad durante 180 días y recordamos si ya respondiste a la invitación de avisos.
            </PolicyRow>
            <section>
              <h2>Lo que podés elegir</h2>
              <PolicyRow optional icon={ShoppingBag} title="Catálogo">
                Guardamos filtros y orden, hasta 10 búsquedas y 15 productos vistos durante 30 días. Si compartís el navegador, otras personas podrían verlos. Podés borrar los historiales desde el catálogo.
              </PolicyRow>
              <PolicyRow optional icon={Bell} title="Avisos">
                Las promociones se muestran durante su vigencia y las cervezas nuevas durante 48 horas. Guardamos hasta 200 identificadores de avisos vistos por cuenta mientras esté vigente el permiso. Las notificaciones push se configuran por separado.
              </PolicyRow>
              <PolicyRow optional icon={BarChart2} title="Tráfico">
                Contamos vistas de inicio, catálogo y fichas por día. El mensaje no incluye el texto de búsqueda, la cuenta ni el producto. Los totales ya sumados permanecen al retirar el permiso. Como en cualquier conexión, el servidor recibe datos técnicos de red.
              </PolicyRow>
              <div className="policy-note">
                <Info aria-hidden="true" size={21} />
                <p>Podés comprar aunque rechaces las opciones. Al retirarlas limpiamos los datos opcionales correspondientes de este navegador. Los datos vencidos se descartan al abrir la tienda o durante el uso. Si eliminás los datos del sitio desde tu navegador, se puede cerrar tu sesión y perderse el carrito de invitado.</p>
              </div>
            </section>
            <PolicyRow icon={Database} title="Caché y otros servicios">
              El navegador puede reutilizar imágenes, estilos y programas públicos para acelerar las visitas. Si usás Google o Mercado Pago, esos servicios pueden aplicar sus propias políticas. Este panel controla el almacenamiento opcional de Beervana.
            </PolicyRow>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
