import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();
  if (!isAuthenticated) {
    const factura = /^\/facturas\/\d+$/.test(pathname) ? pathname : undefined;
    return <Navigate to="/login" state={{ factura }} replace />;
  }
  return children;
}
