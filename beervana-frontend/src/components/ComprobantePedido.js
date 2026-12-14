import useAvisoVisto from './useAvisoVisto';
import CargaPedido from './CargaPedido';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { obtenerPedido } from '../services/pedidos';
import Footer from '../components/Footer';
import HojaComprobante, { HojaNoEncontrada } from './HojaComprobante';

/** Comprobante que el cliente imprime o descarga para pagar en el local. */

/**
 * Las barras del código, tres por carácter: una fina o gruesa según cada bit
 * del carácter. No es un simbolismo estándar y no lo lee un lector láser, pero
 * con una sola barra por letra el bloque quedaba del ancho de una uña y no se
 * leía como un código de barras.
 */
function barrasDe(codigo) {
  return codigo.replace(/-/g, '').split('').flatMap((caracter, indice) => {
    const valor = caracter.charCodeAt(0);
    return [0, 1, 2].map(bit => ({
      clave: `${indice}-${bit}`,
      ancho: (valor >> bit) & 1 ? 5 : 2,
    }));
  });
}

function ComprobantePedido() {
  const { codigo } = useParams();
  const navigate = useNavigate();

  const [pedido, setPedido] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  useAvisoVisto('pedidos', !cargando && !error && pedido?.codigo === codigo ? codigo : null);

  useEffect(() => {
    let vigente = true;
    let consultando = false;
    let finalizado = false;
    setCargando(true);
    setError(null);
    setPedido(null);

    const consultar = async (inicial = false) => {
      if (!vigente || finalizado || consultando || (!inicial && document.hidden)) return;
      consultando = true;

      try {
        const { data } = await obtenerPedido(codigo);
        if (!vigente) return;

        if (data.estado === 'pagado' && data.factura?.id) {
          finalizado = true;
          navigate(`/facturas/${data.factura.id}`, { replace: true });
          return;
        }

        if (data.estado === 'pagado') {
          setCargando(true);
          return;
        }

        if (data.estado === 'pendiente') {
          finalizado = true;
          navigate(`/pedidos/${codigo}`, { replace: true });
          return;
        }

        if (data.estado !== 'confirmado') {
          finalizado = true;
          toast.info(`Ese pedido ya no está vigente (${data.estado}).`);
          navigate('/compras', { replace: true });
          return;
        }

        setPedido(data);
        setError(null);
        setCargando(false);
      } catch {
        if (vigente && inicial) {
          setError('No pudimos cargar el pedido.');
          setCargando(false);
        }
      } finally {
        consultando = false;
      }
    };

    consultar(true);
    const actualizar = () => consultar();
    const intervalo = window.setInterval(actualizar, 5000);
    document.addEventListener('visibilitychange', actualizar);

    return () => {
      vigente = false;
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', actualizar);
    };
  }, [codigo, navigate]);

  if (cargando) return <CargaPedido mensaje="Cargando tu comprobante…" />;

  if (error || !pedido) {
    return (
      <>
        <HojaNoEncontrada mensaje={error ?? 'No encontramos ese pedido.'} />
        <Footer />
      </>
    );
  }

  const esRetiro = pedido.metodo_entrega === 'retiro';
  const entrega = esRetiro ? 'Retiro en el local' : 'Envío a domicilio';
  const venceEl = pedido.expira_en ? new Date(pedido.expira_en) : null;

  return (
    <>
      <HojaComprobante
        tipo="P"
        titulo="COMPROBANTE DE PEDIDO"
        referencias={[`Pedido ${pedido.codigo}`]}
        cliente={pedido.user}
        entrega={[entrega, venceEl && `Reservado hasta el ${venceEl.toLocaleString('es-AR')}`].filter(Boolean)}
        items={pedido.items ?? []}
        envioEtiqueta={entrega}
        envio={pedido.envio ?? 0}
        totalEtiqueta="A PAGAR"
        total={pedido.precio_total}
        textoImprimir="Descargar / imprimir"
        pie={
          <>
            <p>
              <strong>Este comprobante no es una factura y no acredita el pago.</strong>{' '}
              Presentalo en el local para abonar; ahí se emite la factura.
            </p>
            {venceEl && <p>La reserva de los productos vence el {venceEl.toLocaleString('es-AR')}.</p>}
          </>
        }
      >
        {/* Al pie: es lo que el cajero busca para saber qué está cobrando.
            Las barras se dibujan con CSS a partir del propio código, sin
            sumar una librería, y el código impreso debajo es el que se tipea. */}
        <section className="comprobante-codigo">
          <span>Código para el mostrador</span>
          <div className="barras" aria-hidden="true">
            {barrasDe(pedido.codigo).map(barra => (
              <i key={barra.clave} style={{ width: `${barra.ancho}px` }} />
            ))}
          </div>
          <strong>{pedido.codigo}</strong>
        </section>
      </HojaComprobante>
      <Footer />
    </>
  );
}

export default ComprobantePedido;
