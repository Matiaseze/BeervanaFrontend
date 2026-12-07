import React, { Suspense, lazy } from 'react';
import AgeGate from './components/AgeGate';
import Cargando from './components/Cargando';
import EtiquetasBotones from './components/EtiquetasBotones';

/* webpackPrefetch hace que el navegador baje la tienda por su cuenta, con la
   prioridad más baja, mientras se muestra el aviso de edad. */
const Tienda = lazy(() => import(/* webpackPrefetch: true */ './Tienda'));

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
