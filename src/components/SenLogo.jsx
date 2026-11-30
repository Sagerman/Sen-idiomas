import { useState } from 'react';
import { INSTITUTE_INFO } from '../config/institute';

/**
 * Logo oficial de SEN Idiomas con carga de PNG local y fallback tipográfico fiel.
 * - `variant="color"` (sobre blanco): carga `/logo-sen-color.png`, fallback "SEN" rojo bold + "IDIOMAS" negro.
 * - `variant="white"` (sobre negro): carga `/logo-sen-blanco.png`, fallback "SEN" blanco bold + "IDIOMAS" blanco.
 */
export default function SenLogo({ variant = 'color', className = '' }) {
  const [imageStatus, setImageStatus] = useState('loading');
  const isWhite = variant === 'white';
  const logoSrc = isWhite ? INSTITUTE_INFO.logos.white : INSTITUTE_INFO.logos.color;

  return (
    <span className={`inline-flex items-center select-none ${className}`}>
      {imageStatus !== 'error' && (
        <img
          src={logoSrc}
          alt="SEN Idiomas"
          decoding="async"
          onLoad={() => setImageStatus('loaded')}
          onError={() => setImageStatus('error')}
          className={
            imageStatus === 'loaded'
              ? 'h-10 w-auto object-contain block'
              : 'sr-only pointer-events-none'
          }
        />
      )}

      {imageStatus !== 'loaded' && (
        <span className="inline-flex flex-col leading-none">
          <span className="inline-flex items-baseline gap-1">
            <span
              className={`text-[1.65rem] font-extrabold tracking-[-0.05em] leading-[0.88] ${
                isWhite ? 'text-white' : 'text-[#D23228]'
              }`}
            >
              SEN
            </span>
            <span
              aria-hidden="true"
              className={`inline-block w-1.5 h-1.5 ${
                isWhite ? 'bg-[#D23228]' : 'bg-[#0E0E0E]'
              }`}
            />
          </span>
          <span
            className={`mt-1 text-[0.625rem] font-bold tracking-[0.28em] uppercase leading-none ${
              isWhite ? 'text-white/90' : 'text-[#111111]'
            }`}
          >
            IDIOMAS
          </span>
        </span>
      )}
    </span>
  );
}
