/**
 * Píldora redondeada (`rounded-full`) reservada exclusivamente para niveles/grupos
 * (`Kids`, `A1`, `A2`, `B1`, `B2`, `C1`).
 */
export default function LevelBadge({ level, variant = 'red', className = '' }) {
  const variants = {
    red: 'bg-[#D23228] text-white border border-[#D23228]',
    dark: 'bg-[#0E0E0E] text-white border border-white/15',
    light: 'bg-white text-[#111111] border border-[#E5E5E5]',
    subtle: 'bg-[#F4F4F4] text-[#111111] border border-[#E5E5E5]',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 text-[0.72rem] font-bold uppercase tracking-[0.12em] leading-snug ${
        variants[variant] || variants.red
      } ${className}`}
    >
      {level}
    </span>
  );
}
