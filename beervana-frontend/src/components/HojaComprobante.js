import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft } from 'react-feather';
import './HojaComprobante.css';

/**
 * Hoja imprimible que comparten la factura y el comprobante de pedido.
 *
 * Las dos pantallas mostraban el mismo papel con el markup duplicado, así que
 * cualquier arreglo había que hacerlo dos veces (y el de mobile no se había
 * hecho en ninguna). Acá está una sola vez y cada pantalla le pasa lo suyo.
 *
 * El mismo markup se presenta de tres formas, todas resueltas en el CSS:
 * una hoja A4 en pantalla ancha, fichas apiladas en el celular, y siempre A4
 * al imprimir o exportar el PDF, sin importar desde qué pantalla se haga.
 */

// Datos del emisor. Cuando existan de verdad, salen de la configuración.
export const EMISOR = {
  nombre: 'Beervana',
  descripcion: 'Cervezas artesanales',
  domicilio: 'Trelew, Chubut, Argentina',
  email: 'contacto@beervana.com',
  cuit: '30-00000000-0',
};

/** Los importes del papel van con dos decimales y sin separador de miles. */
const pesos = valor => `$${Number(valor ?? 0).toFixed(2)}`;

/** Lo que el cliente ve cuando el documento no existe o no es suyo. */
export function HojaNoEncontrada({ mensaje }) {
  const navigate = useNavigate();

  return (
    <div className="factura-fondo">
      <div className="container py-5 text-center">
        <p style={{ color: '#7b4b32' }}>{mensaje}</p>
        <button
          type="button"
          className="btn"
          style={{ border: '2px solid #7b4b32', color: '#7b4b32' }}
          onClick={() => navigate('/compras')}
        >
          Ir a mis compras
        </button>
      </div>
    </div>
  );
}

export default function HojaComprobante({
  tipo,
  titulo,
  referencias = [],
  conCuit = false,
  cliente,
  entrega = [],
  items = [],
  envioEtiqueta,
  envio = 0,
  totalEtiqueta,
  total,
  textoImprimir,
  children,
  pie,
}) {
  const navigate = useNavigate();
  const mercaderia = items.reduce((suma, item) => suma + Number(item.subtotal ?? 0), 0);

  return (
    <div className="factura-fondo">
      <div className="container">
        {/* d-print-none es la utilidad de Bootstrap para esto y vive en su
            propio @media print, que se emite al final del bundle. Va además
            de la regla de HojaComprobante.css: dos mecanismos independientes
            para que los botones no salgan impresos. */}
        <div className="factura-acciones d-print-none d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <button
            type="button"
            className="btn d-flex align-items-center gap-2"
            style={{ border: '2px solid #7b4b32', color: '#7b4b32' }}
            onClick={() => navigate('/compras')}
          >
            <ArrowLeft size={16} /> Volver a mis compras
          </button>

          <button
            type="button"
            className="btn d-flex align-items-center gap-2"
            style={{ backgroundColor: '#7b4b32', color: 'white' }}
            onClick={() => window.print()}
          >
            <Printer size={16} /> {textoImprimir}
          </button>
        </div>

        <article className="factura-hoja">
          <header className="factura-encabezado">
            <div className="factura-emisor">
              <h1>{EMISOR.nombre}</h1>
              <p>{EMISOR.descripcion}</p>
              <p>{EMISOR.domicilio}</p>
              <p>{EMISOR.email}</p>
              {/* El comprobante de pedido no lo lleva: no es fiscal. */}
              {conCuit && <p>CUIT: {EMISOR.cuit}</p>}
            </div>

            <div className="factura-comprobante">
              <div className="tipo">{tipo}</div>
              {/* Las referencias van envueltas para que en el celular el
                  recuadro del tipo quede al costado del bloque entero y no
                  solo del título. */}
              <div className="factura-referencias">
                <p><strong>{titulo}</strong></p>
                {referencias.map(texto => <p key={texto}>{texto}</p>)}
              </div>
            </div>
          </header>

          <section className="factura-bloques">
            <div className="factura-bloque">
              <h2>Cliente</h2>
              <p>{cliente?.name ?? '—'}</p>
              <p>{cliente?.email ?? ''}</p>
            </div>

            <div className="factura-bloque">
              <h2>Entrega</h2>
              {entrega.map(texto => <p key={texto}>{texto}</p>)}
            </div>
          </section>

          <table className="factura-items">
            <thead>
              <tr>
                <th>Descripción</th>
                <th className="num">Cant.</th>
                <th className="num">P. unitario</th>
                <th className="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td>{item.cerveza?.nombre ?? 'Producto'}</td>
                  {/* data-etiqueta: en el celular la tabla pasa a fichas y el
                      encabezado deja de verse, así que el CSS saca de acá el
                      nombre de cada dato y lo pone al lado del número. */}
                  <td className="num" data-etiqueta="Cantidad">{item.cantidad}</td>
                  <td className="num" data-etiqueta="P. unitario">{pesos(item.precio_unitario)}</td>
                  <td className="num" data-etiqueta="Subtotal">{pesos(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="factura-totales">
            <tbody>
              <tr>
                <td>Mercadería</td>
                <td>{pesos(mercaderia)}</td>
              </tr>
              <tr>
                <td>{envioEtiqueta}</td>
                <td>{pesos(envio)}</td>
              </tr>
              <tr className="total">
                <td>{totalEtiqueta}</td>
                <td>{pesos(total)}</td>
              </tr>
            </tbody>
          </table>

          {children}

          <footer className="factura-pie">{pie}</footer>
        </article>
      </div>
    </div>
  );
}
