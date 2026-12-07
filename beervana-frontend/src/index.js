import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Acá no se importa Bootstrap: lo hace Tienda.js, que se carga aparte.
// El aviso de edad, que es la primera pantalla, no usa ni una de sus clases,
// así que esperar sus 262 KB para dibujarlo era tiempo regalado.
//
// El CartProvider vive en Tienda.js, envolviendo al AuthProvider.
// Si se lo agrega también acá quedan dos estados de carrito independientes.
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
