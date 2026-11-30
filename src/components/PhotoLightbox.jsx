import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { getSedeCode, getSedeName } from '../config/institute';
import { downloadOriginalPhoto } from '../services/photoService';
import { formatBytes } from '../utils/formatters';
import LevelBadge from './LevelBadge';

/**
 * Visor ampliado (Lightbox) sobre <dialog> nativo en top-layer.
 * Cumple con modern-web-guidance:
 * - Apertura via showModal() sin role="dialog", aria-modal ni bloqueo de body overflow.
 * - Light-dismiss declarativo con closedby="any" + fallback para navegadores sin closedBy.
 * - Navegación por teclado (ArrowLeft / ArrowRight) y Escape nativo de <dialog>.
 */
export default function PhotoLightbox({ photos, activeIndex, onChangeIndex, onClose }) {
  const dialogRef = useRef(null);
  const contentRef = useRef(null);
  const titleId = useId();
  const [downloadState, setDownloadState] = useState('idle');

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length;
  const activePhoto = isOpen ? photos[activeIndex] : null;
  const hasMultiple = photos.length > 1;

  // Sincroniza apertura/cierre con el top-layer nativo
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Limpia returnValue y notifica al padre cuando el dialog se cierra (Esc, botón o backdrop)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // Fallback obligatorio para light-dismiss cuando closedBy no está soportado (p. ej. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;

    const isOutsideContent = (event) => {
      const container = contentRef.current;
      if (!container) return false;
      const rect = container.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event) => {
      pressedOutside = isOutsideContent(event);
    };

    const handlePointerUp = (event) => {
      if (pressedOutside && isOutsideContent(event)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isOpen]);

  // Navegación con flechas de teclado (Escape lo gestiona <dialog> nativamente)
  useEffect(() => {
    if (!isOpen || !hasMultiple) return;

    const handleKeyDown = (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onChangeIndex((activeIndex + 1) % photos.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasMultiple, activeIndex, photos.length, onChangeIndex]);

  useEffect(() => {
    setDownloadState('idle');
  }, [activePhoto?.id]);

  const handlePrev = () => {
    if (!hasMultiple) return;
    onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    if (!hasMultiple) return;
    onChangeIndex((activeIndex + 1) % photos.length);
  };

  const handleDownload = async () => {
    if (!activePhoto || downloadState === 'downloading') return;
    setDownloadState('downloading');
    try {
      await downloadOriginalPhoto(activePhoto);
      setDownloadState('done');
      setTimeout(() => setDownloadState('idle'), 2200);
    } catch {
      setDownloadState('idle');
    }
  };

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: 'any' }}
      aria-labelledby={titleId}
      className="sen-lightbox"
    >
      {activePhoto && (
        <div ref={contentRef} className="flex h-full w-full flex-col justify-between">
          {/* Barra superior discreta */}
          <div className="flex items-center justify-between gap-4 border-b border-white/12 bg-[#0E0E0E]/90 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-[#D23228] shrink-0">
                {getSedeCode(activePhoto.sedeId)}
              </span>
              <h1
                id={titleId}
                className="truncate text-[0.9375rem] font-semibold text-white"
              >
                {getSedeName(activePhoto.sedeId)}
              </h1>
              <LevelBadge level={activePhoto.level} variant="red" />
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="text-[0.8125rem] font-medium tabular-nums text-[#A3A3A3]">
                {activeIndex + 1} / {photos.length}
              </span>
              <button
                type="button"
                autoFocus
                onClick={() => dialogRef.current?.close()}
                aria-label="Cerrar visor de fotografía"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#161616] text-white transition-colors hover:border-[#D23228] hover:bg-[#D23228]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Escenario central con fotografía completa sin recortes */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden px-3 py-4 sm:px-16 sm:py-6">
            {hasMultiple && (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Fotografía anterior"
                className="absolute left-3 sm:left-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#0E0E0E]/85 text-white transition-colors hover:border-[#D23228] hover:bg-[#D23228]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <figure className="flex max-h-full max-w-full items-center justify-center">
              <img
                src={activePhoto.previewUrl}
                alt={`Clausura SEN Idiomas — ${getSedeName(activePhoto.sedeId)}, nivel ${activePhoto.level} (${activePhoto.fileName})`}
                className="max-h-[calc(100dvh-13.5rem)] max-w-full w-auto h-auto object-contain select-none"
              />
            </figure>

            {hasMultiple && (
              <button
                type="button"
                onClick={handleNext}
                aria-label="Fotografía siguiente"
                className="absolute right-3 sm:right-5 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#0E0E0E]/85 text-white transition-colors hover:border-[#D23228] hover:bg-[#D23228]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Barra inferior oscura con metadatos y descarga original */}
          <div className="border-t border-white/12 bg-[#0E0E0E] px-4 py-4 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 text-[0.875rem]">
                  <span className="font-semibold text-white">
                    {getSedeName(activePhoto.sedeId)}
                  </span>
                  <LevelBadge level={activePhoto.level} variant="dark" />
                  <span className="text-white/30" aria-hidden="true">·</span>
                  <span className="font-mono text-[0.8125rem] text-[#A3A3A3] break-all">
                    {activePhoto.fileName}
                  </span>
                  {activePhoto.originalSizeBytes ? (
                    <>
                      <span className="text-white/30" aria-hidden="true">·</span>
                      <span className="text-[0.8125rem] text-[#A3A3A3]">
                        Original {formatBytes(activePhoto.originalSizeBytes)}
                      </span>
                    </>
                  ) : null}
                </div>
                <p className="text-[0.78rem] text-[#A3A3A3]">
                  Vista previa optimizada · El botón descarga el archivo original sin pérdida de calidad
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownload}
                disabled={downloadState === 'downloading'}
                className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-none bg-[#D23228] px-6 py-3.5 text-[0.875rem] font-semibold tracking-[0.02em] text-white transition-colors hover:bg-[#B5261D] disabled:opacity-70"
              >
                {downloadState === 'done' ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Descarga iniciada</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {downloadState === 'downloading'
                        ? 'Preparando archivo...'
                        : 'Descargar máxima calidad'}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
