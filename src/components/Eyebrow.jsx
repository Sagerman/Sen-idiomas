/**
 * Antetítulo (Eyebrow) editorial estilo SEN Idiomas:
 * Línea horizontal roja `w-6 h-[2px] bg-[#D23228]` + mayúsculas con tracking 0.2em.
 */
export default function Eyebrow({ children, theme = 'light', className = '' }) {
  const isDark = theme === 'dark';

  return (
    <p
      className={`inline-flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.2em] leading-snug ${
        isDark ? 'text-white' : 'text-[#D23228]'
      } ${className}`}
    >
      <span aria-hidden="true" className="inline-block w-6 h-[2px] shrink-0 bg-[#D23228]" />
      <span>{children}</span>
    </p>
  );
}
