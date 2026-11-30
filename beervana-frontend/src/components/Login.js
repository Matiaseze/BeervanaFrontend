import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'react-feather';
import { toast } from 'react-toastify';
import { login as loginService } from '../services/auth';
import { useAuth } from '../AuthContext';
import Footer from './Footer';
import { leerInvitado } from '../utils/carritoInvitado';
import './RegistroDesign.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pending = useRef(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (pending.current) return;

    pending.current = true;
    setLoading(true);
    setError('');

    try {
      const data = await loginService(email.trim(), password);

      if (!data.token) {
        throw new Error('Respuesta sin token');
      }

      const volverAlCarrito = sessionStorage.getItem('beervana_checkout_return') === '/cart' || leerInvitado().length > 0;
      const guardado = await login(data.token, data.user?.id ?? email.trim().toLowerCase());
      if (guardado !== false) toast.success('¡Bienvenido a Beervana!');
      sessionStorage.removeItem('beervana_checkout_return');
      navigate(volverAlCarrito || guardado === false ? '/cart' : '/', {replace:true});
    } catch (err) {
      const errors = err.response?.data?.errors;

      const message = errors
        ? Object.values(errors).flat().join(' ')
        : err.response?.status === 401
          ? 'El correo o la contraseña son incorrectos.'
          : err.response?.data?.message ||
            'No pudimos iniciar sesión. Revisá tu conexión e intentá de nuevo.';

      setError(message);
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  return (
    <>
      <main className="bv-register-page bv-login-page">
        <section
          className="bv-register-card"
          aria-labelledby="login-title"
        >
          <aside className="bv-register-art" aria-hidden="true">
            <div>
              <span>BEERVANA</span>
              <h2>Buenas birras. Buenos momentos.</h2>
            </div>
          </aside>

          <div className="bv-register-content">
            <h1 id="login-title">Iniciá sesión</h1>

            <p className="bv-register-intro">
              Volvé a disfrutar de Beervana.
            </p>

            <form onSubmit={handleSubmit} aria-busy={loading}>
              {error && (
                <div className="bv-register-alert" role="alert">
                  {error}
                </div>
              )}

              <div className="bv-register-field">
                <label htmlFor="login-email">
                  Correo electrónico
                </label>

                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="ejemplo@email.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError('');
                  }}
                  required
                />
              </div>

              <div className="bv-register-field">
                <label htmlFor="login-password">
                  Contraseña
                </label>

                <div className="bv-password-wrap">
                  <input
                    id="login-password"
                    name="password"
                    type={visible ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Tu contraseña"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setError('');
                    }}
                    required
                  />

                  <button
                    type="button"
                    className="bv-password-toggle"
                    onClick={() => setVisible((previous) => !previous)}
                    aria-controls="login-password"
                    aria-label={
                      visible
                        ? 'Ocultar contraseña'
                        : 'Mostrar contraseña'
                    }
                    aria-pressed={visible}
                  >
                    {visible ? (
                      <EyeOff size={20} aria-hidden="true" />
                    ) : (
                      <Eye size={20} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="bv-register-submit"
                disabled={loading}
              >
                {loading ? 'Ingresando…' : 'Ingresar'}
              </button>

              <p className="bv-register-login">
                ¿Todavía no tenés cuenta?{' '}
                <Link to="/registro">Registrate</Link>
              </p>
            </form>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}