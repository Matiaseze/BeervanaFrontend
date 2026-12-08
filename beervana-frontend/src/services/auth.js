// src/services/auth.js
import api from './api';

export const login = async (email, password) => {
  const response = await api.post('/login', { email, password }, {
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }
  });
  return response.data;
};

export const register = async (userData) => {
  const response = await api.post('/register', userData);
  return response.data;
};

// El credential es el ID token que devuelve Google. El backend lo valida y
// responde con la misma forma que /login: { user, token }.
export const loginConGoogle = async (credential) => {
  const response = await api.post('/auth/google', { credential });
  return response.data;
};

export const logout = async () => {
  await api.post('/logout'); // Laravel cierra sesión del lado backend
};
