import React, { useEffect, useState } from 'react';
import { Dropdown, Navbar as BootstrapNavbar } from 'react-bootstrap';
import './Navigation.css';
import CampanitaPagos from './CampanitaPagos';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import logo from '../logo';
import { ShoppingCart, Package, LogOut, User } from 'react-feather';
import { useCart } from '../CartContext';
import { useAuth } from '../AuthContext';
import { toast } from 'react-toastify';

function Navbar() {
  const [expanded, setExpanded] = useState(false);
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const closeMenu = () => setExpanded(false);
  const { cartItems, pedidosPendientes, refrescarPedidoPendiente } = useCart();
  const { isAuthenticated, logout, user } = useAuth();
  const itemCount = cartItems.reduce((sum, item) => sum + Number(item.cantidad), 0);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const enLogin = /^\/login\/?$/i.test(pathname);

  useEffect(() => {
    refrescarPedidoPendiente();
    if (!isAuthenticated) return;
    // Reconsulta al navegar, volver de Mercado Pago o recuperar la pestaña.
    const actualizar = () => {
      if (document.visibilityState === 'visible') refrescarPedidoPendiente();
    };
    window.addEventListener('focus', actualizar);
    document.addEventListener('visibilitychange', actualizar);
    const intervalo = setInterval(actualizar, 60000);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener('focus', actualizar);
      document.removeEventListener('visibilitychange', actualizar);
    };
  }, [isAuthenticated, pathname, refrescarPedidoPendiente]);

  const handleLogout = async () => {
    if (cerrandoSesion) return;
    setCerrandoSesion(true);
    const aviso = toast.loading('Cerrando sesión…');
    try {
      if (!await logout()) return;
      toast.success('Sesión cerrada con éxito');
      navigate('/');
    } finally {
      toast.dismiss(aviso);
      setCerrandoSesion(false);
    }
  };

  return (
    <BootstrapNavbar expand="lg" variant="dark" expanded={expanded} onToggle={setExpanded} className="beervana-navbar">
      <div className="container-fluid">
        <Link onClick={closeMenu} className="navbar-brand" to="/" data-tooltip="Ir al inicio">
          <img src={logo} alt="Logo" width="206" height="80" />
        </Link>
        <BootstrapNavbar.Toggle aria-controls="navbarNav" aria-label="Abrir o cerrar menú" />
        <BootstrapNavbar.Collapse className="justify-content-between" id="navbarNav">
          <ul className="navbar-nav mx-auto">
            <li className="nav-item">
              <Link onClick={closeMenu} className="nav-link" data-tooltip="off" style={{ fontSize: '1.4rem' }} to="/">Inicio</Link>
            </li>
            <li className="nav-item">
              <Link onClick={closeMenu} className="nav-link" data-tooltip="off" style={{ fontSize: '1.4rem' }} to="/productos">Productos</Link>
            </li>
            <li className="nav-item">
              <Link onClick={closeMenu} className="nav-link" data-tooltip="off" style={{ fontSize: '1.4rem' }} to="/sobre-nosotros">Sobre nosotros</Link>
            </li>
          </ul>

          <div className={`beervana-nav-actions${isAuthenticated || !enLogin ? ' bv-nav-compacta' : ''}`}>
            {isAuthenticated ? (
              <>
                {user?.token && <CampanitaPagos key={user.token} alAbrirFactura={closeMenu} />}
                <Link onClick={closeMenu} to="/cart" data-tooltip="Ver carrito" className="btn btn-outline-light d-flex align-items-center gap-2"
                  aria-label={`Carrito: ${itemCount} productos`}>
                  <ShoppingCart size={18} aria-hidden="true" />
                  <span className={itemCount > 0 ? "bv-cart-count" : undefined} aria-hidden="true">({itemCount})</span>
                </Link>
                <Dropdown align="end" key={user} className="bv-cuenta">
                  <Dropdown.Toggle id="beervana-cuenta" data-tooltip="Mi cuenta" variant="outline-light"
                    className="d-flex align-items-center gap-2"
                    aria-label={`Mi cuenta: ${pedidosPendientes.length} pedidos pendientes de pago`}>
                    <User size={18} aria-hidden="true" />
                    {pedidosPendientes.length > 0 && (
                      <span className="bv-pending-count m-0" aria-hidden="true">{pedidosPendientes.length}</span>
                    )}
                  </Dropdown.Toggle>
                  <Dropdown.Menu>
                    <Dropdown.Item as={Link} to="/mis-datos" onClick={closeMenu}>
                      <User size={17} aria-hidden="true" /> Mis datos
                    </Dropdown.Item>
                    <Dropdown.Item as={Link} to="/compras" onClick={closeMenu}>
                      <Package size={17} aria-hidden="true" /> Mis compras
                      {pedidosPendientes.length > 0 && (
                        <span className="bv-pending-count ms-auto"
                          aria-label={`${pedidosPendientes.length} pedidos pendientes de pago`}>
                          {pedidosPendientes.length}
                        </span>
                      )}
                    </Dropdown.Item>
                    <Dropdown.Divider />
                    <Dropdown.Item as="button" disabled={cerrandoSesion} onClick={() => { closeMenu(); handleLogout(); }}>
                      <LogOut size={17} aria-hidden="true" /> Cerrar sesión
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </>
            ) : (
              <>
                <Link onClick={closeMenu} to="/cart" data-tooltip="Ver carrito"
                  aria-label={`Ver carrito: ${itemCount} productos`}
                  className="btn btn-outline-light d-flex align-items-center gap-2">
                  <ShoppingCart size={18} aria-hidden="true" />
                  <span className={itemCount > 0 ? 'bv-cart-count' : undefined} aria-hidden="true">({itemCount})</span>
                </Link>
                {enLogin ? (
                  <Link onClick={closeMenu} to="/registro" className="btn btn-outline-warning">
                    Registrarse
                  </Link>
                ) : (
                  <Link onClick={closeMenu} to="/login" data-tooltip="Ingresar" aria-label="Ingresar"
                    className="btn btn-outline-warning d-flex align-items-center">
                    <User size={19} aria-hidden="true" />
                  </Link>
                )}
              </>
            )}
          </div>
        </BootstrapNavbar.Collapse>
      </div>
    </BootstrapNavbar>
  );
}

export default Navbar;