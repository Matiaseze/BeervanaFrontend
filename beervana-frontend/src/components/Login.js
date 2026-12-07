import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'react-feather';
import { login as loginService, loginConGoogle } from '../services/auth';
import useEntrar from '../hooks/useEntrar';
import BotonGoogle from './BotonGoogle';
import Footer from './Footer';
import './RegistroDesign.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pending = useRef(false);
  const entrar = useEntrar();

  const mensajeDeError = (err, porDefecto) => {
    const errors = err.response?.data?.errors;

    return errors
      ? Object.values(errors).flat().join(' ')
      : err.response?.status === 401
        ? 'El correo o la contraseña son incorrectos.'
        : err.response?.data?.message || porDefecto;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (pending.current) return;

    pending.current = true;
    setLoading(true);
    setError('');

    try {
      const data = await loginService(email.trim(), password);

      await entrar(data, { idAlternativo: email.trim().toLowerCase() });
    } catch (err) {
      setError(mensajeDeError(err, 'No pudimos iniciar sesión. Revisá tu conexión e intentá de nuevo.'));
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  const handleGoogle = async (credential) => {
    if (pending.current || !credential) return;

    pending.current = true;
    setLoading(true);
    setError('');

    try {
      const data = await loginConGoogle(credential);

      await entrar(data);
    } catch (err) {
      setError(mensajeDeError(err, 'No pudimos ingresar con Google. Intentá de nuevo.'));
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

            {error && (
              <div className="bv-register-alert" role="alert">
                {error}
              </div>
            )}

            <BotonGoogle onCredential={handleGoogle} deshabilitado={loading} />

            <form onSubmit={handleSubmit} aria-busy={loading}>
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