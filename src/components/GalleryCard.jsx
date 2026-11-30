import { Maximize2 } from 'lucide-react';
import { getSedeCode, getSedeName } from '../config/institute';
import LevelBadge from './LevelBadge';

/**
 * Tarjeta editorial de fotografía 3:2.
 * Regla crítica:
 * - Contenedor estricto `aspect-[3/2]` y `rounded-none`.
 * - Imagen con `object-contain` sobre fondo `#0E0E0E` para mostrar el 100% de la toma
 *   horizontal 3:2 sin recortar cabezas ni el logo de SEN Idiomas en la esquina superior izquierda.
 * - Overlay editorial únicamente en la franja inferior para mantener libre la esquina superior izquierda.
 */
export default function GalleryCard({ photo, index, onOpen }) {
  const isPriorityLcpCandidate = index < 2;
  const sedeName = getSedeName(photo.sedeId);
  const sedeCode = getSedeCode(photo.sedeId);

  return (
    <article className="group flex flex-col rounded-none border border-[#E5E5E5] bg-white transition-colors hover:border-[#0E0E0E]">
      <button
        type="button"
        onClick={() => onOpen(index)}
        aria-label={`Ampliar fotografía de ${sedeName}, nivel ${photo.level} (${photo.fileName})`}
        className="relative block w-full overflow-hidden rounded-none bg-[#0E0E0E] text-left focus-visible:outline-offset-[-2px]"
      >
        <div className="aspect-[3/2] w-full overflow-hidden bg-[#0E0E0E]">
          <img
            src={photo.previewUrl}
            alt={`Clausura SEN Idiomas — ${sedeName}, nivel ${photo.level}`}
            width={photo.width || 1500}
            height={photo.height || 1000}
            decoding="async"
            {...(isPriorityLcpCandidate
              ? { fetchPriority: 'high' }
              : { loading: 'lazy' })}
            className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.02] group-focus-visible:scale-[1.02]"
          />
        </div>

        {/* Overlay editorial inferior plano sin degradados (esquina superior izquierda 100% despejada) */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 border-t border-white/15 bg-[#0E0E0E]/88 px-4 py-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden="true"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="truncate text-[0.8125rem] font-semibold text-white">
              {sedeName}
            </span>
            <LevelBadge level={photo.level} variant="red" />
          </div>

          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#111111]">
            <Maximize2 className="h-4 w-4" />
          </span>
        </div>
      </button>

      {/* Pie editorial discreto bajo la foto (visible siempre, ideal en móvil y escritorio) */}
      <div className="flex items-center justify-between gap-3 border-t border-[#E5E5E5] bg-white px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[0.8125rem]">
            <span className="font-bold tabular-nums text-[#D23228]">{sedeCode}</span>
            <span className="truncate font-semibold text-[#111111]">{sedeName}</span>
          </div>
          <p className="mt-0.5 truncate font-mono text-[0.72rem] text-[#525252]">
            {photo.fileName}
          </p>
        </div>

        <LevelBadge level={photo.level} variant="subtle" className="shrink-0" />
      </div>
    </article>
  );
}
