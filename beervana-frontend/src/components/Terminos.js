import React from 'react';
import Footer from './Footer';
import './Terminos.css';

export default function Terminos() {
  return (
    <>
      <main className="bv-terms-page">
        <article className="bv-terms-document" aria-labelledby="bv-terms-title">
          <header>
            <h1 id="bv-terms-title">Términos y condiciones de Beervana</h1>
            <p className="bv-terms-date">Última actualización: [fecha-de-hoy 🙂]</p>
          </header>
          <p>
            Nos reservamos el derecho de actualizar estos términos cuando queramos, igual que
            cambias de cerveza ligera a oscura según tu estado emocional. Te avisaremos… si nos
            acordamos (estábamos ocupados catando nuevas recetas).
          </p>

          <section>
            <h2>1. Edad mínima</h2>
            <p>Al entrar a este sitio, juras solemnemente que:</p>
            <ol type="I">
              <li>Tenes al menos 18 años (o la edad legal para tomar en tu país, no somos tus padres).</li>
              <li>No culparás a nuestras cervezas por tus decisiones cuestionables después de la sexta lata.</li>
              <li>Si no estás de acuerdo, vete en paz… pero ¿en serio vas a decirle no a una buena cheve?</li>
            </ol>
          </section>

          <section>
            <h2>2. Propiedad intelectual</h2>
            <ol type="I">
              <li>Las recetas, logos y nombres de nuestras cervezas son más nuestros que el último trago de tu IPA favorita.</li>
              <li>Si copias algo, te enviaremos a "Juan el Tragos" (nuestro abogado ficticio con resaca crónica) a cobrarte... en cerveza.</li>
            </ol>
          </section>

          <section>
            <h2>3. Responsabilidad</h2>
            <p>No nos hacemos responsables si:</p>
            <ol type="I">
              <li>Confundes una Stout con café en el desayuno.</li>
              <li>Tu perro se toma tu cerveza artesanal (¡tienen buen gusto!).</li>
              <li>Intentas catar cervezas a las 8 AM y tu jefe te descubre (aunque lo entendemos).</li>
            </ol>
          </section>

          <section>
            <h2>4. Ley aplicable</h2>
            <p>
              Cualquier disputa se resolverá en "La Corte de la Cerveza Fría" (ubicada en el bar de la
              esquina), con jueces vestidos de remeras y sentencias dictadas en rondas de shots.
            </p>
          </section>

          <section>
            <h2>5. Contacto</h2>
            <p>¿Problemas? Escríbenos a:</p>
            <address>
              <span aria-hidden="true">📧 </span><a href="mailto:beervana@gmail.com">beervana@gmail.com</a>
              <br />
              <span aria-hidden="true">📍 </span>[UNPSJB, sede Trelew]
            </address>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
