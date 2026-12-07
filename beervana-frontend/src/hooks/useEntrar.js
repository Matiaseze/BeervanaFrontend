import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../AuthContext';
import { leerInvitado } from '../utils/carritoInvitado';

/**
 * Lo que pasa después de obtener el token, igual para el formulario, el
 * registro y el ingreso con Google: recuperar el carrito de la cuenta y
 * decidir adónde ir.
 */
export default function useEntrar() {
  const { login } = useAuth();
  const navigate = useNavigate();

  return async (data, { mensaje = '¡Bienvenido a Beervana!', idAlternativo } = {}) => {
    if (!data?.token) throw new Error('Respuesta sin token');

    const volverAlCarrito =
      sessionStorage.getItem('beervana_checkout_return') === '/cart' ||
      leerInvitado().length > 0;

    const guardado = await login(data.token, data.user?.id ?? idAlternativo);

    if (guardado !== false) toast.success(mensaje);

    sessionStorage.removeItem('beervana_checkout_return');
    navigate(volverAlCarrito || guardado === false ? '/cart' : '/', { replace: true });

    return guardado;
  };
}
