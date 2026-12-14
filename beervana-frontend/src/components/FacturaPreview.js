import useAvisoVisto from './useAvisoVisto';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { obtenerFactura } from '../services/factura';
import Footer from '../components/Footer';
import HojaComprobante, { HojaNoEncontrada } from './HojaComprobante';
import CargaPedido from './CargaPedido';

/** Vista previa de la factura, con el mismo aspecto que va a tener impresa. */

function FacturaPreview() {
  const { id } = useParams();

  const [factura, setFactura] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  useAvisoVisto('pagos', !cargando && !error && factura && String(factura.id) === id ? id : null);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError(null);
    setFactura(null);

    obtenerFactura(id)
      .then(res => { if (vigente) setFactura(res.data); })
      .catch(err => {
        console.error('No se pudo cargar la factura:', err);
        if (vigente) setError('No encontramos esa factura.');
      })
      .finally(() => { if (vigente) setCargando(false); });

    return () => { vigente = false; };
  }, [id]);

  if (cargando) return <CargaPedido mensaje="Cargando factura…" />;

  if (error || !factura) {
    return (
      <>
        <HojaNoEncontrada mensaje={error ?? 'No encontramos esa factura.'} />
        <Footer />
      </>
    );
  }

  const esRetiro = factura.pedido?.metodo_entrega === 'retiro';
  const entrega = esRetiro ? 'Retiro en el local' : 'Envío a domicilio';
  const numero = String(factura.id).padStart(8, '0');

  return (
    <>
      <HojaComprobante
        tipo="B"
        titulo="FACTURA"
        conCuit
        referencias={[
          `N.º ${numero}`,
          `Fecha: ${new Date(factura.fecha).toLocaleDateString('es-AR')}`,
        ]}
        cliente={factura.user}
        entrega={[entrega, `Pedido N.º ${factura.pedido?.id}`]}
        items={factura.pedido?.items ?? []}
        envioEtiqueta={entrega}
        envio={factura.pedido?.envio ?? 0}
        totalEtiqueta="TOTAL"
        total={factura.precio_total}
        textoImprimir="Exportar PDF"
        pie={
          <>
            <p>Comprobante no válido como factura fiscal. Documento generado por Beervana.</p>
            <p>¡Gracias por tu compra!</p>
          </>
        }
      />
      <Footer />
    </>
  );
}

export default FacturaPreview;
