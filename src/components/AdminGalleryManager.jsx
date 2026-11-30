import { useMemo, useState } from 'react';
import { Loader2, Maximize2, RotateCcw, Search, Trash2 } from 'lucide-react';
import { LEVELS, SEDES, getSedeCode, getSedeName } from '../config/institute';
import { deletePhoto } from '../services/photoService';
import { formatBytes } from '../utils/formatters';
import ConfirmDialog from './ConfirmDialog';
import Eyebrow from './Eyebrow';
import LevelBadge from './LevelBadge';
import PhotoLightbox from './PhotoLightbox';

export default function AdminGalleryManager({ photos, isLoading = false }) {
  const [filterSede, setFilterSede] = useState('all');
  const [filterLevel, setFilterLevel] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [photoToDelete, setPhotoToDelete] = useState(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((photo) => {
      const matchesSede = filterSede === 'all' || photo.sedeId === filterSede;
      const matchesLevel = filterLevel === 'all' || photo.level === filterLevel;
      const matchesQuery =
        !q ||
        photo.fileName.toLowerCase().includes(q) ||
        getSedeName(photo.sedeId).toLowerCase().includes(q);
      return matchesSede && matchesLevel && matchesQuery;
    });
  }, [photos, filterSede, filterLevel, searchQuery]);

  const hasFilters = filterSede !== 'all' || filterLevel !== 'all' || searchQuery.trim() !== '';

  const handleConfirmDelete = async () => {
    if (!photoToDelete) return;
    const target = photoToDelete;
    setPhotoToDelete(null);
    setDeleteError('');
    setDeletingPhotoId(target.id);

    try {
      await deletePhoto(target);
    } catch (error) {
      setDeleteError(
        error?.message || 'No se pudo eliminar la fotografía de Cloudflare R2 y Firestore.'
      );
    } finally {
      setDeletingPhotoId(null);
    }
  };

  return (
    <section
      aria-labelledby="gallery-manager-heading"
      className="rounded-none border border-[#E5E5E5] bg-white"
    >
      <div className="border-b border-[#E5E5E5] px-5 py-6 sm:px-8">
        <Eyebrow>Catálogo Publicado</Eyebrow>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="gallery-manager-heading"
              className="text-[1.5rem] sm:text-[1.75rem] font-extrabold tracking-tight text-[#111111]"
            >
              Gestor de{' '}
              <span className="editorial-serif-accent text-[#D23228]">Galería.</span>
            </h2>
            <p className="mt-1 text-[0.875rem] text-[#525252]">
              Revisa las fotografías publicadas en la nube, filtra por sede o nivel y elimina
              registros de Cloudflare R2 y Firestore cuando sea necesario.
            </p>
          </div>

          <p className="text-[0.8125rem] font-semibold text-[#525252] tabular-nums">
            {filteredPhotos.length} de {photos.length} fotografías
          </p>
        </div>
      </div>

      {/* Barra de filtros del administrador */}
      <div className="border-b border-[#E5E5E5] bg-[#F4F4F4] px-5 py-5 sm:px-8 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="admin-sede-filter" className="sr-only">
              Filtrar galería por sede
            </label>
            <select
              id="admin-sede-filter"
              value={filterSede}
              onChange={(e) => setFilterSede(e.target.value)}
              className="w-full rounded-none border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-[0.875rem] font-semibold text-[#111111]"
            >
              <option value="all">Todas las sedes ({SEDES.length})</option>
              {SEDES.map((sede) => (
                <option key={sede.id} value={sede.id}>
                  {sede.code} — {sede.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5 relative">
            <label htmlFor="admin-search-filter" className="sr-only">
              Buscar por nombre de archivo
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525252]"
              aria-hidden="true"
            />
            <input
              id="admin-search-filter"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre de archivo..."
              className="w-full rounded-none border border-[#E5E5E5] bg-white py-2.5 pl-10 pr-4 text-[0.875rem] text-[#111111] placeholder:text-[#525252]/70"
            />
          </div>

          <div className="md:col-span-2 flex items-center md:justify-end">
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilterSede('all');
                  setFilterLevel('all');
                  setSearchQuery('');
                }}
                className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-[#D23228] underline underline-offset-4 hover:text-[#B5261D]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>

        <div
          role="group"
          aria-label="Filtrar galería administrativa por nivel"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={filterLevel === 'all'}
            onClick={() => setFilterLevel('all')}
            className={`rounded-full border px-3.5 py-1 text-[0.75rem] font-bold uppercase tracking-[0.1em] transition-colors ${
              filterLevel === 'all'
                ? 'border-[#D23228] bg-[#D23228] text-white'
                : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#0E0E0E]'
            }`}
          >
            Todos
          </button>
          {LEVELS.map((level) => {
            const isActive = filterLevel === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={isActive}
                onClick={() => setFilterLevel(level)}
                className={`rounded-full border px-3.5 py-1 text-[0.75rem] font-bold uppercase tracking-[0.1em] transition-colors ${
                  isActive
                    ? 'border-[#D23228] bg-[#D23228] text-white'
                    : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#0E0E0E]'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cuadrícula de gestión */}
      <div className="p-5 sm:p-8 space-y-5">
        {deleteError && (
          <div
            role="alert"
            className="rounded-none border-l-4 border-[#D23228] bg-[#D23228]/8 px-4 py-3 text-[0.8125rem] font-medium text-[#111111]"
          >
            {deleteError}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="rounded-none border border-[#E5E5E5] bg-[#F4F4F4] animate-pulse"
              >
                <div className="aspect-[3/2] w-full bg-[#E5E5E5]" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-2/3 bg-[#E5E5E5]" />
                  <div className="h-3 w-1/2 bg-[#E5E5E5]" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPhotos.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPhotos.map((photo, index) => {
              const isDeleting = deletingPhotoId === photo.id;
              return (
                <article
                  key={photo.id}
                  className={`flex flex-col rounded-none border border-[#E5E5E5] bg-white ${
                    isDeleting ? 'opacity-60' : ''
                  }`}
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden bg-[#0E0E0E]">
                    <img
                      src={photo.previewUrl}
                      alt={`${getSedeName(photo.sedeId)} ${photo.level} — ${photo.fileName}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[0.8125rem] font-bold text-[#111111]">
                          <span className="mr-1.5 text-[#D23228]">{getSedeCode(photo.sedeId)}</span>
                          {getSedeName(photo.sedeId)}
                        </span>
                        <LevelBadge level={photo.level} variant="subtle" />
                      </div>

                      <p className="truncate font-mono text-[0.75rem] text-[#525252]">
                        {photo.fileName}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.72rem] text-[#525252]">
                        <span>Original: {formatBytes(photo.originalSizeBytes)}</span>
                        <span>WebP: {formatBytes(photo.previewSizeBytes)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-[#E5E5E5] pt-3">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setLightboxIndex(index)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-none border border-[#E5E5E5] bg-white px-3 py-2 text-[0.78rem] font-semibold text-[#111111] transition-colors hover:border-[#0E0E0E] disabled:opacity-50"
                      >
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ver</span>
                      </button>

                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setPhotoToDelete(photo)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-none border border-[#E5E5E5] bg-white px-3 py-2 text-[0.78rem] font-semibold text-[#D23228] transition-colors hover:border-[#D23228] hover:bg-[#D23228] hover:text-white disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            <span>Eliminando</span>
                          </>
                        ) : (
                          <>
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Eliminar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-none border border-[#E5E5E5] bg-[#F4F4F4] px-6 py-12 text-center">
            <p className="text-[0.9375rem] font-bold text-[#111111]">
              {photos.length === 0
                ? 'Aún no hay fotografías publicadas en la galería.'
                : 'No se encontraron fotografías con los filtros actuales.'}
            </p>
            <p className="mt-1 text-[0.8125rem] text-[#525252]">
              {photos.length === 0
                ? 'Sube el primer lote arriba para comenzar a publicar en Cloudflare R2 y Firestore.'
                : 'Sube un nuevo lote arriba o restablece los filtros de sede y nivel.'}
            </p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(photoToDelete)}
        title="¿Eliminar fotografía de la galería?"
        description={
          photoToDelete
            ? `Se eliminará permanentemente "${photoToDelete.fileName}" (${getSedeName(
                photoToDelete.sedeId
              )} · ${photoToDelete.level}) tanto de Cloudflare R2 como de Cloud Firestore.`
            : ''
        }
        confirmLabel="Eliminar fotografía"
        cancelLabel="Cancelar"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPhotoToDelete(null)}
      />

      <PhotoLightbox
        photos={filteredPhotos}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </section>
  );
}
