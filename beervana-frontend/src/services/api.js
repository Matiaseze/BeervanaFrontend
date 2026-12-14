import axios from 'axios';

/**
 * A qué backend le pega el frontend. Sale de REACT_APP_API_URL en vez de estar
 * escrito acá, así cambiar de backend no es editar código: se cambia el valor
 * y se rearma.
 */
const URL_API = process.env.REACT_APP_API_URL || 'http://localhost:8000/my_api';

const api = axios.create({
  baseURL: URL_API,
});

// Agregar token automáticamente si existe
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Rutas que responden 401 como parte de su funcionamiento normal: un login con
// credenciales incorrectas no significa que la sesión haya vencido.
const RUTAS_PUBLICAS = ['/login', '/register'];

// Sesión vencida: sin esto el token inválido quedaba en localStorage,
// isAuthenticated seguía en true porque solo mira que exista, y cada request
// moría en silencio. Desde la UI se ve como "hago click y no pasa nada".
api.interceptors.response.use(
  response => response,
  error => {
    const url = error.config?.url || '';
    const esPublica = RUTAS_PUBLICAS.some(ruta => url.endsWith(ruta));

    // Una respuesta tardía de otra sesión no debe invalidar el token actual.
    const vigente = localStorage.getItem('token');
    if (error.response?.status === 401 && !esPublica && vigente &&
        error.config?.headers?.Authorization === `Bearer ${vigente}`) {
      localStorage.removeItem('token');
      // Conservamos la copia de la cuenta para recuperar fallos; el invitado usa otra clave.
      sessionStorage.setItem('beervana_checkout_return', '/cart');
      // Redirección dura: este módulo está fuera del árbol de React y no puede
      // usar useNavigate. Al recargar, AuthProvider arranca sin sesión.
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

export default api;
