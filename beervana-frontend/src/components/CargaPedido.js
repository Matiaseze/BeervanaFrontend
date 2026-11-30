import './CargaPedido.css';

export default function CargaPedido({ mensaje }) {
  return (
    <main className="bv-reserva">
      <div className="bv-reserva-card" role="status">
        <span className="spinner-border bv-reserva-spinner" aria-hidden="true" />
        <h1>{mensaje}</h1>
      </div>
    </main>
  );
}
