import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { signInPhotographer } from '../services/authService';
import Eyebrow from './Eyebrow';
import SenLogo from './SenLogo';

/**
 * Login minimalista del Panel del Fotógrafo (`/admin`) conectado a Firebase Auth.
 */
export default function AdminLogin({ onAuthenticated }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSubmitting(true);

    try {
      const user = await signInPhotographer({ email, password });
      onAuthenticated(user);
    } catch (error) {
      setErrorMessage(error.message || 'No fue posible iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex flex-1 items-center justify-center bg-[#F4F4F4] px-4 py-14 sm:px-6 lg:py-20">
      <div className="w-full max-w-md">
        <div className="rounded-none border border-[#E5E5E5] bg-white p-7 sm:p-10">
          <div className="space-y-4 border-b border-[#E5E5E5] pb-6">
            <SenLogo variant="color" />
            <Eyebrow>Acceso Privado</Eyebrow>
            <h1 className="text-[1.875rem] font-extrabold tracking-tight text-[#111111] leading-tight">
              Panel del{' '}
              <span className="editorial-serif-accent text-[#D23228]">Fotógrafo.</span>
            </h1>
            <p className="text-[0.875rem] text-[#525252] leading-relaxed">
              Inicia sesión con tu cuenta autorizada de Firebase para subir lotes a Cloudflare R2 y
              administrar la galería oficial por sede y nivel.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-none border-l-4 border-[#D23228] bg-[#D23228]/8 px-4 py-3 text-[0.8125rem] font-medium text-[#111111]"
              >
                {errorMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-[0.75rem] font-bold uppercase tracking-[0.16em] text-[#111111]"
              >
                Correo institucional
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="fotografia@senidiomas.com"
                className="w-full rounded-none border border-[#E5E5E5] bg-white px-4 py-3 text-[0.9375rem] text-[#111111] placeholder:text-[#525252]/60 transition-colors focus:border-[#0E0E0E]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="current-password"
                className="block text-[0.75rem] font-bold uppercase tracking-[0.16em] text-[#111111]"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="current-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-none border border-[#E5E5E5] bg-white py-3 pl-4 pr-12 text-[0.9375rem] text-[#111111] placeholder:text-[#525252]/60 transition-colors focus:border-[#0E0E0E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 inline-flex items-center justify-center px-3.5 text-[#525252] transition-colors hover:text-[#111111]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2.5 rounded-none bg-[#0E0E0E] px-6 py-3.5 text-[0.875rem] font-semibold tracking-[0.03em] text-white transition-colors hover:bg-[#D23228] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Verificando acceso...' : 'Ingresar al panel'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
