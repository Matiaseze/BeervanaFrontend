import api from './api';

// Público: solo devuelve productos disponibles, nunca datos de clientes.
export const obtenerHome = (config) => api.get('/home', config);
