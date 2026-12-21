import Traffic from './components/Traffic';
/* La tienda entera: router, contextos, barra de navegación y pantallas.
 *
 * Vive separada de App.js para que no forme parte de la carga inicial. Quien
 * llega al sitio ve primero el aviso de edad, que no usa ninguna de estas
 * piezas ni una sola clase de Bootstrap. Teniéndolo todo junto, el navegador
 * tenía que bajar y ejecutar 262 KB de CSS de Bootstrap y el JavaScript de las
 * diecisiete pantallas antes de poder dibujar ese aviso.
 *
 * El import de App.js lleva webpackPrefetch, así que este archivo se baja solo,
 * en segundo plano y con la prioridad más baja, mientras la persona lee el
 * aviso. Para cuando confirma la edad, ya está. */
import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { CartProvider } from './CartContext';
import { AuthProvider } from './AuthContext';
import ProtectedRoute from './ProtectedRoute';
import AvisoCarrito from './components/AvisoCarrito';
import Cargando from './components/Cargando';
import Navbar from './components/Navbar';
import CookieConsent from './components/CookieConsent';
const CookiePolicy = lazy(() => import('./components/CookiePolicy'));

/* Cada pantalla viaja en su propio archivo y se baja al entrar a su ruta. */
const Home = lazy(() => import('./components/Home'));
const ProductList = lazy(() => import('./components/ProductList'));
const ProductDetail = lazy(() => import('./components/ProductDetail'));
const Cart = lazy(() => import('./components/Cart'));
const Login = lazy(() => import('./components/Login'));
const Registro = lazy(() => import('./components/Registro'));
const Terminos = lazy(() => import('./components/Terminos'));
const SobreNosotros = lazy(() => import('./components/SobreNosotros'));
const Pago = lazy(() => import('./components/Pago'));
const Compras = lazy(() => import('./components/Compras'));
const DetallePedido = lazy(() => import('./components/DetallePedido'));
const ComprobantePedido = lazy(() => import('./components/ComprobantePedido'));
const FacturaPreview = lazy(() => import('./components/FacturaPreview'));
const MisDatos = lazy(() => import('./components/MisDatos'));

const esDestino = ruta => /^\/productos(?:\/|\?promocion=)[0-9]+$/.test(ruta);
const entrada = new URLSearchParams(window.location.search).get('bvAbrir');
if (window.location.pathname === '/' && esDestino(entrada)) {
  window.history.replaceState(window.history.state, '', entrada);
}

function EnlacePush() {
  const navegar = useNavigate();
  React.useEffect(() => {
    const abrir = event => {
      if (event.data?.tipo !== 'bv-abrir' || !esDestino(event.data.ruta)) return;
      if (!/^\/(productos(\/\d+)?)?$/.test(window.location.pathname)) return;
      navegar(event.data.ruta);
      event.ports[0]?.postMessage(true);
    };
    navigator.serviceWorker?.addEventListener?.('message', abrir);
    return () => navigator.serviceWorker?.removeEventListener?.('message', abrir);
  }, [navegar]);
  return null;
}

export default function Tienda() {
  return (
    <Router>
      <EnlacePush />
      <Traffic />
      {/* CartProvider va por fuera AuthProvider usa useCart() en su logout,
          así que necesita tener el contexto de carrito por encima. */}
      <CartProvider>
        <AuthProvider>
          <Navbar />
          <Suspense fallback={<Cargando />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/productos" element={<ProductList />} />
              <Route path="/productos/:id" element={<ProductDetail />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/terminos-y-condiciones" element={<Terminos />} />
              <Route path="/politica-de-cookies" element={<CookiePolicy />} />
              <Route path="/sobre-nosotros" element={<SobreNosotros />} />
              <Route path="/pago" element={
                <ProtectedRoute>
                  <Pago />
                </ProtectedRoute>
              } />
              <Route path="/compras" element={
                <ProtectedRoute>
                  <Compras />
                </ProtectedRoute>
              } />
              <Route path="/pedidos/:codigo" element={
                <ProtectedRoute>
                  <DetallePedido />
                </ProtectedRoute>
              } />
              <Route path="/pedidos/:codigo/comprobante" element={
                <ProtectedRoute>
                  <ComprobantePedido />
                </ProtectedRoute>
              } />
              <Route path="/facturas/:id" element={
                <ProtectedRoute>
                  <FacturaPreview />
                </ProtectedRoute>
              } />
              <Route path="/mis-datos" element={<ProtectedRoute><MisDatos /></ProtectedRoute>} />
            </Routes>
          </Suspense>
          <AvisoCarrito />
          <CookieConsent />
          <ToastContainer position="top-right" limit={1} pauseOnHover pauseOnFocusLoss autoClose={4500} toastClassName="bv-toast" />
        </AuthProvider>
      </CartProvider>
    </Router>
  );
}
