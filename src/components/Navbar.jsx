import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Menu, X } from 'lucide-react';
import { INSTITUTE_INFO } from '../config/institute';
import SenLogo from './SenLogo';

export default function Navbar({ showAnnouncement = true }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const navLinks = [
    { label: 'Galería', href: '/#galeria' },
    { label: 'Sedes', href: '/#sedes' },
    { label: 'Niveles', href: '/#niveles' },
  ];

  return (
    <>
      {showAnnouncement && (
        <div className="bg-[#D23228] text-white px-4 py-2 text-center">
          <p className="text-[0.6875rem] sm:text-[0.72rem] font-semibold uppercase tracking-[0.2em] leading-relaxed">
            {INSTITUTE_INFO.announcement}
          </p>
        </div>
      )}

      <header
        id="sen-site-header"
        className="sticky top-0 z-40 w-full border-b border-[#E5E5E5] bg-white"
      >
        <nav
          aria-label="Navegación principal"
          className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-3"
            aria-label="SEN Idiomas — Ir al inicio de la galería"
          >
            <SenLogo variant="color" />
            <span className="hidden sm:inline-block h-6 w-px bg-[#E5E5E5]" aria-hidden="true" />
            <span className="hidden sm:inline-block text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[#525252]">
              {isAdminRoute ? 'Panel Fotógrafo' : 'Clausura y Grados'}
            </span>
          </Link>

          {/* Enlaces centrales en escritorio */}
          {!isAdminRoute && (
            <ul className="hidden md:flex items-center gap-8">
              {navLinks.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-[0.875rem] font-semibold text-[#111111] transition-colors hover:text-[#D23228]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          )}

          {/* CTA derecha (sin ningún enlace público hacia /admin) */}
          <div className="hidden md:flex items-center gap-3">
            {isAdminRoute ? (
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 rounded-none border border-[#0E0E0E] bg-white px-5 py-2.5 text-[0.8125rem] font-semibold tracking-[0.04em] text-[#111111] transition-colors hover:bg-[#0E0E0E] hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Ver Galería Pública</span>
              </Link>
            ) : (
              <a
                href="/#galeria"
                className="inline-flex items-center gap-2.5 rounded-none bg-[#0E0E0E] px-5 py-2.5 text-[0.8125rem] font-semibold tracking-[0.04em] text-white transition-colors hover:bg-[#D23228]"
              >
                <span>Buscar mis fotos</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>

          {/* Botón menú móvil */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            className="inline-flex md:hidden items-center justify-center rounded-none border border-[#E5E5E5] p-2.5 text-[#111111] transition-colors hover:border-[#0E0E0E]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </nav>

        {/* Panel móvil */}
        {mobileMenuOpen && (
          <div
            id="mobile-nav-panel"
            className="border-t border-[#E5E5E5] bg-white px-4 py-5 md:hidden"
          >
            {!isAdminRoute && (
              <ul className="flex flex-col gap-3 pb-4 border-b border-[#E5E5E5]">
                {navLinks.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="block py-1.5 text-[0.9375rem] font-semibold text-[#111111] hover:text-[#D23228]"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-4">
              {isAdminRoute ? (
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-none border border-[#0E0E0E] bg-white px-5 py-3 text-[0.875rem] font-semibold text-[#111111]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Ver Galería Pública</span>
                </Link>
              ) : (
                <a
                  href="/#galeria"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-none bg-[#0E0E0E] px-5 py-3 text-[0.875rem] font-semibold text-white"
                >
                  <span>Buscar mis fotos</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
