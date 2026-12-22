import React, { Suspense, lazy } from 'react';
import AgeGate from './components/AgeGate';
import Cargando from './components/Cargando';
import EtiquetasBotones from './components/EtiquetasBotones';

// La precarga opcional se solicita únicamente desde el aviso de edad.
const Tienda = lazy(() => import('./Tienda'));

function App() {
  return (
    <>
      <EtiquetasBotones />
      <AgeGate>
        <Suspense fallback={<Cargando />}>
          <Tienda />
        </Suspense>
      </AgeGate>
    </>
  );
}

export default App;
