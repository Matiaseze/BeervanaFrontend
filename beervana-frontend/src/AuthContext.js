import React, { createContext, useContext, useState } from 'react';
import { useCart } from './CartContext';
import { useNavigate } from 'react-router-dom';
import { logout as apiLogout } from './services/auth';
import { toast } from 'react-toastify';

// Crea el contexto que comparte el estado de la sesión
const AuthContext = createContext();

/** Recupera la sesión guardada en este navegador, si hay alguna. */
const leerSesionGuardada = () => {
  const token = localStorage.getItem('token');

  return token ? { token } : null;
};

export const AuthProvider = ({ children }) => {
  // Ejecuta leerSesionGuardada al inicializar el estado,user contiene el token, no el perfil completo
  const [user, setUser] = useState(leerSesionGuardada);

  const {
    iniciarSesionCarrito,
    guardarAntesDeSalir,
    clearCartLocal,
  } = useCart();

  const navigate = useNavigate();

  /** Completa el inicio de sesión una vez que llegó el token. */
  const login = async (token, userId) => {
    const sincronizado = await iniciarSesionCarrito(token, userId);

    setUser({ token });

    return sincronizado;
  };

  /** Cierra la sesión del usuario. Primero espera el guardado del carrito. */
  const logout = async () => {
    try {
      await guardarAntesDeSalir();
    } catch (err) {
      toast.error(
        err.message ||
          'No pudimos guardar tu carrito. Reintentá antes de salir.'
      );

      return false;
    }

    try {
      // Solicita al backend la invalidación de los tokens de sesión.
      await apiLogout();
    } catch {
      // Si falla la petición, igualmente permite salir del navegador.
      // En ese caso no podemos confirmar la invalidación en el servidor.
      toast.info('Cerramos la sesión en este dispositivo.');
    }

    // Elimina la credencial guardada en este navegador.
    localStorage.removeItem('token');

    // Retira de la pantalla el carrito de la cuenta y recupera,
    // si corresponde, el carrito invitado pendiente.
    clearCartLocal();

    // Actualiza los componentes que dependen de la sesión.
    setUser(null);

    navigate('/login');

    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,

        // Indica si existe una sesión en el estado del frontend.
        // No reemplaza la validación del token en el backend.
        isAuthenticated: !!user,

        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);