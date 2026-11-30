import { ArrowUpRight, Clock, Mail, Phone } from 'lucide-react';
import { INSTITUTE_INFO, SEDES } from '../config/institute';
import SenLogo from './SenLogo';

export default function Footer() {
  return (
    <footer className="bg-[#0E0E0E] text-white border-t border-white/12">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Columna marca */}
          <div className="md:col-span-5 space-y-5">
            <SenLogo variant="white" />
            <p className="editorial-copy text-[0.9375rem] text-[#A3A3A3] leading-relaxed">
              {INSTITUTE_INFO.tagline}
            </p>
            <div className="pt-1">
              <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white/60 mb-2.5">
                Presencia Regional ({SEDES.length} Sedes)
              </p>
              <p className="text-[0.8125rem] text-[#A3A3A3] leading-relaxed">
                {SEDES.map((s) => s.name).join(' · ')}
              </p>
            </div>
          </div>

          {/* Columna Explora (sin enlace público a /admin) */}
          <div className="md:col-span-3 space-y-4">
            <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-[#D23228]">
              Explora
            </h2>
            <ul className="space-y-3 text-[0.9rem] text-[#A3A3A3]">
              <li>
                <a href="/#galeria" className="transition-colors hover:text-white">
                  Galería de Clausura
                </a>
              </li>
              <li>
                <a href="/#sedes" className="transition-colors hover:text-white">
                  Sedes Regionales
                </a>
              </li>
              <li>
                <a href="/#niveles" className="transition-colors hover:text-white">
                  Niveles Kids · A1 — C1
                </a>
              </li>
              <li>
                <a
                  href={INSTITUTE_INFO.contact.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-white transition-colors hover:text-[#D23228]"
                >
                  <span>Sitio Oficial senidiomas.com</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Columna Contacto */}
          <div className="md:col-span-4 space-y-4">
            <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-[#D23228]">
              Contacto
            </h2>
            <ul className="space-y-3.5 text-[0.9rem] text-[#A3A3A3]">
              <li>
                <a
                  href={INSTITUTE_INFO.contact.phoneHref}
                  className="inline-flex items-center gap-3 transition-colors hover:text-white"
                >
                  <Phone className="h-4 w-4 shrink-0 text-[#D23228]" aria-hidden="true" />
                  <span>{INSTITUTE_INFO.contact.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={INSTITUTE_INFO.contact.emailHref}
                  className="inline-flex items-center gap-3 transition-colors hover:text-white break-all"
                >
                  <Mail className="h-4 w-4 shrink-0 text-[#D23228]" aria-hidden="true" />
                  <span>{INSTITUTE_INFO.contact.email}</span>
                </a>
              </li>
              <li className="inline-flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-[#D23228]" aria-hidden="true" />
                <span>{INSTITUTE_INFO.contact.schedule}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Barra inferior legal */}
        <div className="mt-12 flex flex-col gap-3 border-t border-white/12 pt-6 text-[0.8125rem] text-[#A3A3A3] sm:flex-row sm:items-center sm:justify-between">
          <p>{INSTITUTE_INFO.legalFooter}</p>
          <p>© {new Date().getFullYear()} {INSTITUTE_INFO.name}. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
