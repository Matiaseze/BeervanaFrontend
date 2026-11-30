import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ProductList from './components/ProductList';
import ProductDetail from './components/ProductDetail';
import Home from './components/Home';
import AgeGate from './components/AgeGate';
import Registro from './components/Registro';
import Terminos from './components/Terminos';
import SobreNosotros from './components/SobreNosotros';
import Cart from './components/Cart';
import AvisoCarrito from './components/AvisoCarrito';
import EtiquetasBotones from './components/EtiquetasBotones';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Pago from './components/Pago';
import Compras from './components/Compras';
import DetallePedido from './components/DetallePedido';
import FacturaPreview from './components/FacturaPreview';
import ComprobantePedido from './components/ComprobantePedido';
import { CartProvider } from './CartContext'; // <- importás el provider
import { AuthProvider } from './AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import MisDatos from './components/MisDatos';
import ProtectedRoute from './ProtectedRoute'; // Para las rutas protegidas

function App() {
  return (
    <>
      <EtiquetasBotones />
      <AgeGate>
        <Router>
          {/* CartProvider va por fuera AuthProvider usa useCart() en su logout,
              así que necesita tener el contexto de carrito por encima. */}
          <CartProvider>
            <AuthProvider>
              <Navbar />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/productos" element={<ProductList />} />
                <Route path="/productos/:id" element={<ProductDetail />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/login" element={<Login />} />
                <Route path="/registro" element={<Registro />} />
                <Route path="/terminos-y-condiciones" element={<Terminos />} />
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
              <AvisoCarrito />
              <ToastContainer position="top-right" autoClose={3000} toastClassName="bv-toast" />
            </AuthProvider>
          </CartProvider>
        </Router>
      </AgeGate>
    </>
  );
}

export default App;