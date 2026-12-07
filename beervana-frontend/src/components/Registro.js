import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'react-feather';
import { toast } from 'react-toastify';
import Footer from './Footer';
import BotonGoogle from './BotonGoogle';
import { register, login as loginService, loginConGoogle } from '../services/auth';
import useEntrar from '../hooks/useEntrar';
import './RegistroDesign.css';


export default function Registro() {
  const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '', terms: false });
  const [visible, setVisible] = useState({ password: false, password_confirmation: false });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const pending = useRef(false);
  const formRef = useRef(null);
  const navigate = useNavigate();
  const entrar = useEntrar();

  const change = ({ target }) => {
    setForm(prev => ({ ...prev, [target.name]: target.type === 'checkbox' ? target.checked : target.value }));
    setErrors(prev => ({ ...prev, [target.name]: null, ...(target.name === 'password' ? { password_confirmation: null } : {}) }));
    setFormError('');
  };

  const showErrors = (next) => {
    setErrors(next);
    const first = Object.keys(next)[0];
    formRef.current?.elements.namedItem(first)?.focus();
  };

  const submit = async (event) => {
    event.preventDefault();
    if (pending.current) return;
    const next = {};
    if (!form.name.trim()) next.name = 'Ingresá tu nombre.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Ingresá un correo electrónico válido.';
    if (form.password.length < 6) next.password = 'La contraseña debe tener al menos 6 caracteres.';
    if (!form.password_confirmation || form.password !== form.password_confirmation) next.password_confirmation = 'Las contraseñas deben coincidir.';
    if (!form.terms) next.terms = 'Aceptá los términos y condiciones para continuar.';
    if (Object.keys(next).length) { showErrors(next); return; }
    pending.current = true;
    setSubmitting(true);
    setFormError('');
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, password_confirmation: form.password_confirmation });
    } catch (error) {
      const serverErrors = error.response?.data?.errors;
      if (serverErrors) {
        const messages = Object.fromEntries(Object.entries(serverErrors).map(([key, value]) => [key, Array.isArray(value) ? value.join(' ') : String(value)]));
        showErrors(messages);
        setFormError(Object.values(messages).join(' '));
      } else {
        setFormError(error.response?.data?.message || 'No pudimos crear tu cuenta. Revisá tu conexión e intentá de nuevo.');
      }
      pending.current = false;
      setSubmitting(false);
      return;
    }
    // El registro ya terminó: si falla el login no hay que volver a crear la cuenta.
    try {
      const data = await loginService(form.email.trim(), form.password);

      await entrar(data, {
        mensaje: '¡Tu cuenta está lista! Bienvenido a Beervana.',
        idAlternativo: form.email.trim().toLowerCase(),
      });
    } catch {
      toast.info('Tu cuenta fue creada. Iniciá sesión para continuar.');
      navigate('/login');
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  };

  const conGoogle = async (credential) => {
    if (pending.current || !credential) return;

    pending.current = true;
    setSubmitting(true);
    setFormError('');

    try {
      const data = await loginConGoogle(credential);

      await entrar(data, { mensaje: '¡Tu cuenta está lista! Bienvenido a Beervana.' });
    } catch (error) {
      const errores = error.response?.data?.errors;

      setFormError(
        errores
          ? Object.values(errores).flat().join(' ')
          : error.response?.data?.message || 'No pudimos ingresar con Google. Intentá de nuevo.'
      );
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  };

  const passwordField = (name, label) => (
    <div className="bv-register-field">
      <label htmlFor={`register-${name}`}>{label}</label>
      <div className="bv-password-wrap">
        <input id={`register-${name}`} name={name} type={visible[name] ? 'text' : 'password'}
          value={form[name]} onChange={change} autoComplete="new-password" required minLength={6}
          aria-invalid={!!errors[name]} aria-describedby={`${name}-help`} />
        <button type="button" className="bv-password-toggle" aria-controls={`register-${name}`}
          aria-label={`${visible[name] ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`} aria-pressed={visible[name]}
          onClick={() => setVisible(prev => ({ ...prev, [name]: !prev[name] }))}>
          {visible[name] ? <Eye size={20} aria-hidden="true" /> : <EyeOff size={20} aria-hidden="true" />}
        </button>
      </div>
      <small id={`${name}-help`} className={errors[name] ? 'bv-field-error' : 'bv-field-help'}>
        {errors[name] || (name === 'password' ? 'Mínimo 6 caracteres.' : 'Volvé a escribir tu contraseña.')}
      </small>
    </div>
  );

  return (
    <>
      <main className="bv-register-page">
        <section className="bv-register-card" aria-labelledby="register-title">
          <aside className="bv-register-art" aria-hidden="true">
            <div><span>BEERVANA</span><h2>Tu próxima birra empieza acá.</h2><p></p></div>
          </aside>
          <div className="bv-register-content">
            <h1 id="register-title">Creá tu cuenta</h1>
            <p className="bv-register-intro">Sumate a Beervana. Comprá más rápido y llevá el control de tus pedidos.</p>
            {formError && <div className="bv-register-alert" role="alert">{formError}</div>}
            <BotonGoogle onCredential={conGoogle} deshabilitado={submitting} />
            <form ref={formRef} onSubmit={submit} noValidate aria-busy={submitting}>
              <div className="bv-register-field">
                <label htmlFor="register-name">Nombre</label>
                <input id="register-name" name="name" value={form.name} onChange={change} autoComplete="name" placeholder="Tu nombre" required aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined} />
                {errors.name && <small className="bv-field-error" id="name-error">{errors.name}</small>}
              </div>
              <div className="bv-register-field">
                <label htmlFor="register-email">Correo electrónico</label>
                <input id="register-email" type="email" name="email" value={form.email} onChange={change} autoComplete="email" placeholder="ejemplo@email.com" required aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-error' : undefined} />
                {errors.email && <small className="bv-field-error" id="email-error">{errors.email}</small>}
              </div>
              {passwordField('password', 'Contraseña')}
              {passwordField('password_confirmation', 'Confirmar contraseña')}
              <div className="bv-register-terms">
                <input id="register-terms" type="checkbox" name="terms" checked={form.terms} onChange={change} required aria-invalid={!!errors.terms} aria-describedby={errors.terms ? 'terms-error' : undefined} />
                <label htmlFor="register-terms">Acepto los <Link to="/terminos-y-condiciones" target="_blank" rel="noopener noreferrer">términos y condiciones</Link></label>
              </div>
              {errors.terms && <small id="terms-error" className="bv-field-error">{errors.terms}</small>}
              <button type="submit" className="bv-register-submit" disabled={submitting}>{submitting ? 'Creando tu cuenta…' : 'Crear cuenta'}</button>
              <p className="bv-register-login">¿Ya tenés cuenta? <Link to="/login">Iniciá sesión</Link></p>
            </form>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}