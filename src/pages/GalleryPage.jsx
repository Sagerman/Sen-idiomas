import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUp, Camera, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  LEVELS,
  SEDES,
  TICKER_ITEMS,
  getSedeCode,
  getSedeName,
} from '../config/institute';
import { subscribePhotos } from '../services/photoService';
import Eyebrow from '../components/Eyebrow';
import Footer from '../components/Footer';
import GalleryCard from '../components/GalleryCard';
import LevelBadge from '../components/LevelBadge';
import Navbar from '../components/Navbar';
import PhotoLightbox from '../components/PhotoLightbox';

export default function GalleryPage() {
  const [photos, setPhotos] = useState([]);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedSede, setSelectedSede] = useState('all');
  const [selectedLevel, setSelectedLevel] = useState('all');
  // Permite omitir el paso 2 solo cuando el usuario pulsa explícitamente "Ver todas las fotos de..."
  const [showConsolidated, setShowConsolidated] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(null);

  // Barra compacta de 1 sola línea al scrollear más allá del bloque principal de filtros
  const filterSectionRef = useRef(null);
  const resultsAnchorRef = useRef(null);
  const [showCompactBar, setShowCompactBar] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(69);

  useEffect(() => {
    setIsLoadingPhotos(true);
    setLoadError('');

    return subscribePhotos(
      (items) => {
        setPhotos(items);
        setIsLoadingPhotos(false);
        setLoadError('');
      },
      (error) => {
        setIsLoadingPhotos(false);
        const code = error?.code ? `(${error.code}) ` : '';
        const detail = error?.message || 'Error al leer la colección fotos en Cloud Firestore.';
        setLoadError(`No se pudo cargar la galería: ${code}${detail}`);
      }
    );
  }, []);

  // Mide la altura real del navbar sticky para posicionar la barra compacta justo debajo sin solapamientos
  useEffect(() => {
    const headerEl = document.getElementById('sen-site-header');
    if (!headerEl) return;

    const updateHeight = () => {
      const h = Math.round(headerEl.getBoundingClientRect().height);
      if (h > 0) setHeaderHeight(h);
    };

    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(headerEl);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  // Detecta cuando el bloque principal de filtros sale de pantalla por arriba
  useEffect(() => {
    const target = filterSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const scrolledPastTop = !entry.isIntersecting && entry.boundingClientRect.bottom < headerHeight + 8;
        setShowCompactBar(scrolledPastTop);
      },
      {
        rootMargin: `-${headerHeight}px 0px 0px 0px`,
        threshold: 0,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [headerHeight]);

  // Estados del filtrado guiado bidireccional (Sede ↔ Nivel)
  const isInitialAll = selectedSede === 'all' && selectedLevel === 'all';
  const isBothSelected = selectedSede !== 'all' && selectedLevel !== 'all';
  const isFlowA = selectedLevel !== 'all' && selectedSede === 'all' && !showConsolidated;
  const isFlowB = selectedSede !== 'all' && selectedLevel === 'all' && !showConsolidated;
  const isConsolidatedSingle = !isInitialAll && !isBothSelected && showConsolidated;

  const filteredPhotos = useMemo(() => {
    return photos.filter((photo) => {
      const matchesSede = selectedSede === 'all' || photo.sedeId === selectedSede;
      const matchesLevel = selectedLevel === 'all' || photo.level === selectedLevel;
      return matchesSede && matchesLevel;
    });
  }, [photos, selectedSede, selectedLevel]);

  // Conteo de fotos por sede (considerando el nivel seleccionado si aplica)
  const countsBySede = useMemo(() => {
    const map = {};
    for (const sede of SEDES) map[sede.id] = 0;
    for (const photo of photos) {
      if (selectedLevel === 'all' || photo.level === selectedLevel) {
        map[photo.sedeId] = (map[photo.sedeId] || 0) + 1;
      }
    }
    return map;
  }, [photos, selectedLevel]);

  // Conteo de fotos por nivel para la sede seleccionada (Flujo B)
  const countsByLevelForSelectedSede = useMemo(() => {
    const map = {};
    for (const level of LEVELS) map[level] = 0;
    for (const photo of photos) {
      if (selectedSede === 'all' || photo.sedeId === selectedSede) {
        map[photo.level] = (map[photo.level] || 0) + 1;
      }
    }
    return map;
  }, [photos, selectedSede]);

  const hasActiveFilters = !isInitialAll;

  const handleSelectSede = (sedeId) => {
    setSelectedSede(sedeId);
    setShowConsolidated(false);
    setActivePhotoIndex(null);
  };

  const handleSelectLevel = (level) => {
    setSelectedLevel(level);
    setShowConsolidated(false);
    setActivePhotoIndex(null);
  };

  const handleChangeSedeFromBreadcrumb = () => {
    setSelectedSede('all');
    setShowConsolidated(false);
    setActivePhotoIndex(null);
  };

  const handleChangeLevelFromBreadcrumb = () => {
    setSelectedLevel('all');
    setShowConsolidated(false);
    setActivePhotoIndex(null);
  };

  const handleResetFilters = () => {
    setSelectedSede('all');
    setSelectedLevel('all');
    setShowConsolidated(false);
    setActivePhotoIndex(null);
  };

  const scrollToFilters = () => {
    filterSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectedSedeName = selectedSede !== 'all' ? getSedeName(selectedSede) : '';
  const selectedSedeCode = selectedSede !== 'all' ? getSedeCode(selectedSede) : '';

  const compactBarLabel = useMemo(() => {
    if (isBothSelected) return `${selectedSedeCode} ${selectedSedeName} · ${selectedLevel}`;
    if (isFlowA) return `Nivel ${selectedLevel} · Elige tu sede`;
    if (isFlowB) return `${selectedSedeCode} ${selectedSedeName} · Elige tu nivel`;
    if (selectedSede !== 'all') return `${selectedSedeCode} ${selectedSedeName} · Todos los niveles`;
    if (selectedLevel !== 'all') return `Nivel ${selectedLevel} · Todas las sedes`;
    return 'Todas las sedes · Todos los niveles';
  }, [isBothSelected, isFlowA, isFlowB, selectedSede, selectedSedeCode, selectedSedeName, selectedLevel]);

  return (
    <div className="min-h-dvh flex flex-col bg-white text-[#111111]">
      <Navbar showAnnouncement />

      {/* Barra compacta de 1 sola línea debajo del navbar al scrollear más allá de los filtros */}
      {showCompactBar && (
        <div
          style={{ top: `${headerHeight}px` }}
          className="fixed inset-x-0 z-30 border-b border-[#E5E5E5] bg-white/95 backdrop-blur-xs"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 min-w-0 text-[0.8125rem]">
              <SlidersHorizontal
                className="h-3.5 w-3.5 shrink-0 text-[#D23228]"
                aria-hidden="true"
              />
              <span className="truncate font-bold text-[#111111]">{compactBarLabel}</span>
              {!isFlowA && !isFlowB && (
                <span className="hidden sm:inline text-[#525252] tabular-nums">
                  · {filteredPhotos.length}{' '}
                  {filteredPhotos.length === 1 ? 'fotografía' : 'fotografías'}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="hidden sm:inline-flex items-center gap-1 text-[0.78rem] font-semibold text-[#D23228] underline underline-offset-4 hover:text-[#B5261D]"
                >
                  <span>Ver todas</span>
                </button>
              )}
              <button
                type="button"
                onClick={scrollToFilters}
                className="inline-flex items-center gap-1.5 rounded-none border border-[#0E0E0E] bg-white px-3 py-1.5 text-[0.75rem] font-semibold text-[#111111] transition-colors hover:bg-[#0E0E0E] hover:text-white"
              >
                <span>Cambiar filtros</span>
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* Hero Editorial Compacto */}
        <section className="bg-white border-b border-[#E5E5E5]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8 space-y-5">
                <Eyebrow>Recuerdos que perduran</Eyebrow>

                <h1 className="editorial-hero-title font-extrabold text-[#111111]">
                  <span>
                    No solo estudiaste inglés<span className="-ml-[0.04em]">.</span>
                  </span>{' '}
                  <span className="editorial-serif-accent block sm:inline text-[#D23228]">
                    Vívelo y descárgalo.
                  </span>
                </h1>

                <p className="editorial-copy text-[1rem] sm:text-[1.0625rem] text-[#525252] leading-relaxed">
                  Explora la galería oficial de clausura y grados de SEN Idiomas. Selecciona tu
                  sede regional y tu nivel para revivir cada ceremonia y descargar tus fotografías
                  originales sin pérdida de calidad.
                </p>
              </div>

              <div className="lg:col-span-4 lg:flex lg:justify-end">
                <a
                  href="#galeria"
                  className="inline-flex items-center gap-3 rounded-none bg-[#D23228] px-6 py-3.5 text-[0.875rem] font-semibold tracking-[0.03em] text-white transition-colors hover:bg-[#B5261D]"
                >
                  <span>Explorar fotografías</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Estadísticas minimalistas estilo SEN separadas por líneas verticales delgadas */}
            <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[#E5E5E5] pt-8 sm:grid-cols-3 sm:gap-0">
              <div className="sm:pr-8">
                <p className="text-[0.8125rem] font-extrabold uppercase tracking-[0.16em] text-[#111111]">
                  7 Sedes Regionales
                </p>
                <p className="mt-1 text-[0.8125rem] text-[#525252]">
                  De Acacías y Granada hasta Guaviare, Villanueva y Arauca
                </p>
              </div>

              <div className="sm:border-l sm:border-[#E5E5E5] sm:px-8">
                <p className="text-[0.8125rem] font-extrabold uppercase tracking-[0.16em] text-[#111111]">
                  Kids · A1 — C1
                </p>
                <p className="mt-1 text-[0.8125rem] text-[#525252]">
                  Todas las promociones organizadas por sede y nivel
                </p>
              </div>

              <div className="sm:border-l sm:border-[#E5E5E5] sm:pl-8">
                <p className="text-[0.8125rem] font-extrabold uppercase tracking-[0.16em] text-[#111111]">
                  Calidad Original
                </p>
                <p className="mt-1 text-[0.8125rem] text-[#525252]">
                  Vista rápida en pantalla y archivo maestro en alta resolución
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Franja Divisoria Oscura (#0E0E0E) con estrellas rojas ✦ */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-b border-white/12 bg-[#0E0E0E] py-3.5 text-white"
        >
          <div className="sen-marquee-track">
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                className="flex shrink-0 items-center gap-6 pr-6 text-[0.72rem] font-semibold uppercase tracking-[0.22em]"
              >
                {TICKER_ITEMS.map((item) => (
                  <span key={`${dupIndex}-${item}`} className="inline-flex items-center gap-6">
                    <span>{item}</span>
                    <span className="text-[#D23228]">✦</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Sección de Filtros (Scroll natural — NO sticky para dar máximo espacio a las fotos) */}
        <section
          id="galeria"
          ref={filterSectionRef}
          aria-label="Filtros de la galería por sede y nivel"
          className="scroll-mt-20 border-b border-[#E5E5E5] bg-[#F4F4F4]"
        >
          <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8 space-y-5">
            {/* Filtro por Sede */}
            <div id="sedes" className="scroll-mt-24 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#525252]">
                  01 · Filtra por Sede
                </span>
                <span className="text-[0.75rem] text-[#525252] hidden sm:inline">
                  Empieza por tu sede o por tu nivel
                </span>
              </div>

              <div
                role="group"
                aria-label="Filtrar fotografías por sede"
                className="flex flex-wrap gap-2"
              >
                <button
                  type="button"
                  aria-pressed={selectedSede === 'all'}
                  onClick={() => handleSelectSede('all')}
                  className={`inline-flex items-center gap-2 rounded-none border px-3.5 py-2 text-[0.8125rem] font-semibold transition-colors ${
                    selectedSede === 'all'
                      ? 'border-[#0E0E0E] bg-[#0E0E0E] text-white'
                      : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#0E0E0E]'
                  }`}
                >
                  <span>Todas</span>
                </button>

                {SEDES.map((sede) => {
                  const isActive = selectedSede === sede.id;
                  const count = countsBySede[sede.id] || 0;
                  return (
                    <button
                      key={sede.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectSede(sede.id)}
                      className={`inline-flex items-center gap-2 rounded-none border px-3.5 py-2 text-[0.8125rem] font-semibold transition-colors ${
                        isActive
                          ? 'border-[#0E0E0E] bg-[#0E0E0E] text-white'
                          : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#0E0E0E]'
                      }`}
                    >
                      <span
                        className={`text-[0.7rem] font-bold tabular-nums ${
                          isActive ? 'text-[#D23228]' : 'text-[#525252]'
                        }`}
                      >
                        {sede.code}
                      </span>
                      <span>{sede.name}</span>
                      <span
                        className={`text-[0.7rem] tabular-nums ${
                          isActive ? 'text-white/70' : 'text-[#525252]'
                        }`}
                      >
                        ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filtro por Nivel + Estado resumido */}
            <div
              id="niveles"
              className="scroll-mt-24 flex flex-col gap-4 border-t border-[#E5E5E5] pt-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#525252]">
                  02 · Filtra por Nivel
                </span>

                <div
                  role="group"
                  aria-label="Filtrar fotografías por nivel"
                  className="flex flex-wrap items-center gap-2"
                >
                  <button
                    type="button"
                    aria-pressed={selectedLevel === 'all'}
                    onClick={() => handleSelectLevel('all')}
                    className={`rounded-full border px-4 py-1.5 text-[0.78rem] font-bold uppercase tracking-[0.1em] transition-colors ${
                      selectedLevel === 'all'
                        ? 'border-[#D23228] bg-[#D23228] text-white'
                        : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#0E0E0E]'
                    }`}
                  >
                    Todos
                  </button>

                  {LEVELS.map((level) => {
                    const isActive = selectedLevel === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleSelectLevel(level)}
                        className={`rounded-full border px-4 py-1.5 text-[0.78rem] font-bold uppercase tracking-[0.1em] transition-colors ${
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

              <div className="flex flex-wrap items-center justify-between gap-3 text-[0.8125rem] lg:justify-end">
                <p role="status" aria-live="polite" className="font-medium text-[#525252]">
                  {isFlowA && (
                    <span>
                      Nivel <strong className="font-bold text-[#111111]">{selectedLevel}</strong>{' '}
                      seleccionado · Elige tu sede abajo
                    </span>
                  )}
                  {isFlowB && (
                    <span>
                      Sede <strong className="font-bold text-[#111111]">{selectedSedeName}</strong>{' '}
                      seleccionada · Elige tu nivel abajo
                    </span>
                  )}
                  {!isFlowA && !isFlowB && (
                    <>
                      Mostrando{' '}
                      <strong className="font-bold text-[#111111] tabular-nums">
                        {filteredPhotos.length}
                      </strong>{' '}
                      {filteredPhotos.length === 1 ? 'fotografía' : 'fotografías'}
                      {isBothSelected ? (
                        <span className="text-[#111111]">
                          {' '}
                          · {selectedSedeName} · {selectedLevel}
                        </span>
                      ) : null}
                    </>
                  )}
                </p>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-[#D23228] underline underline-offset-4 transition-colors hover:text-[#B5261D]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Limpiar filtros</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Zona de Resultados: Sub-selector Guiado (Flujo A / Flujo B) o Cuadrícula de Fotos */}
        <section ref={resultsAnchorRef} className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-14">
            {/* FLUJO A: Nivel seleccionado primero -> Paso 2 elegir Sede */}
            {isFlowA && (
              <div className="rounded-none border border-[#E5E5E5] bg-white p-6 sm:p-8 lg:p-10 space-y-8">
                <div className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-3">
                    <Eyebrow>Paso 2 de 2 · Filtrado Guiado</Eyebrow>
                    <h2 className="editorial-section-title font-extrabold text-[#111111]">
                      Nivel {selectedLevel} seleccionado ·{' '}
                      <span className="editorial-serif-accent text-[#D23228]">
                        Ahora elige tu sede:
                      </span>
                    </h2>
                  </div>
                  <LevelBadge level={selectedLevel} variant="red" className="self-start sm:self-auto" />
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {SEDES.map((sede) => {
                    const count = countsBySede[sede.id] || 0;
                    const isEmpty = count === 0;
                    return (
                      <button
                        key={sede.id}
                        type="button"
                        onClick={() => handleSelectSede(sede.id)}
                        className={`group flex items-center justify-between gap-4 rounded-none border p-5 text-left transition-colors ${
                          isEmpty
                            ? 'border-[#E5E5E5] bg-[#F4F4F4]/70 text-[#525252] opacity-65 hover:border-[#0E0E0E] hover:opacity-100'
                            : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[0.75rem] font-bold tabular-nums text-[#D23228]">
                              {sede.code}
                            </span>
                            <span className="truncate text-[0.9375rem] font-bold">
                              {sede.name}
                            </span>
                          </div>
                          <p
                            className={`text-[0.8rem] tabular-nums ${
                              isEmpty
                                ? 'text-[#525252]'
                                : 'text-[#525252] group-hover:text-[#A3A3A3]'
                            }`}
                          >
                            {count} {count === 1 ? 'foto' : 'fotos'} de {selectedLevel}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isEmpty
                              ? 'border-[#E5E5E5] text-[#525252]'
                              : 'border-[#E5E5E5] text-[#111111] group-hover:border-[#D23228] group-hover:bg-[#D23228] group-hover:text-white'
                          }`}
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E5E5] pt-5 text-[0.8125rem]">
                  <button
                    type="button"
                    onClick={() => setShowConsolidated(true)}
                    className="font-semibold text-[#525252] underline underline-offset-4 transition-colors hover:text-[#D23228]"
                  >
                    Ver todas las fotos de {selectedLevel} sin filtrar por sede (
                    {filteredPhotos.length})
                  </button>

                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-semibold text-[#111111] transition-colors hover:text-[#D23228]"
                  >
                    Volver a toda la galería
                  </button>
                </div>
              </div>
            )}

            {/* FLUJO B: Sede seleccionada primero -> Paso 2 elegir Nivel */}
            {isFlowB && (
              <div className="rounded-none border border-[#E5E5E5] bg-white p-6 sm:p-8 lg:p-10 space-y-8">
                <div className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-3">
                    <Eyebrow>Paso 2 de 2 · Filtrado Guiado</Eyebrow>
                    <h2 className="editorial-section-title font-extrabold text-[#111111]">
                      Sede {selectedSedeName} seleccionada ·{' '}
                      <span className="editorial-serif-accent text-[#D23228]">
                        Ahora elige tu nivel:
                      </span>
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-none bg-[#0E0E0E] px-3.5 py-1.5 text-[0.78rem] font-bold text-white self-start sm:self-auto">
                    <span className="text-[#D23228] tabular-nums">{selectedSedeCode}</span>
                    <span>{selectedSedeName}</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
                  {LEVELS.map((level) => {
                    const count = countsByLevelForSelectedSede[level] || 0;
                    const isEmpty = count === 0;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => handleSelectLevel(level)}
                        className={`group flex flex-col justify-between gap-5 rounded-none border p-5 text-left transition-colors ${
                          isEmpty
                            ? 'border-[#E5E5E5] bg-[#F4F4F4]/70 text-[#525252] opacity-65 hover:border-[#0E0E0E] hover:opacity-100'
                            : 'border-[#E5E5E5] bg-white text-[#111111] hover:border-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <LevelBadge
                            level={level}
                            variant={isEmpty ? 'subtle' : 'red'}
                          />
                          <span
                            aria-hidden="true"
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isEmpty
                                ? 'border-[#E5E5E5] text-[#525252]'
                                : 'border-[#E5E5E5] text-[#111111] group-hover:border-white/25 group-hover:bg-white group-hover:text-[#0E0E0E]'
                            }`}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>

                        <div>
                          <p className="text-[1.25rem] font-extrabold tabular-nums leading-none">
                            {count}
                          </p>
                          <p
                            className={`mt-1 text-[0.75rem] ${
                              isEmpty
                                ? 'text-[#525252]'
                                : 'text-[#525252] group-hover:text-[#A3A3A3]'
                            }`}
                          >
                            {count === 1 ? 'fotografía' : 'fotografías'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E5E5] pt-5 text-[0.8125rem]">
                  <button
                    type="button"
                    onClick={() => setShowConsolidated(true)}
                    className="font-semibold text-[#525252] underline underline-offset-4 transition-colors hover:text-[#D23228]"
                  >
                    Ver todas las fotos de {selectedSedeName} ({filteredPhotos.length})
                  </button>

                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-semibold text-[#111111] transition-colors hover:text-[#D23228]"
                  >
                    Volver a toda la galería
                  </button>
                </div>
              </div>
            )}

            {/* VISTA DE RESULTADOS (Estado inicial, Ambos seleccionados o Consolidado opcional) */}
            {!isFlowA && !isFlowB && (
              <>
                {/* Breadcrumb editorial cuando hay filtro activo */}
                {(isBothSelected || isConsolidatedSingle) && (
                  <div className="mb-8 flex flex-col gap-4 rounded-none border border-[#E5E5E5] bg-[#F4F4F4] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <nav aria-label="Ruta de selección" className="sen-breadcrumb">
                        <ol className="text-[0.875rem]">
                          <li>
                            {selectedSede !== 'all' ? (
                              <button
                                type="button"
                                onClick={handleChangeSedeFromBreadcrumb}
                                className="inline-flex items-center gap-1.5 font-bold text-[#111111] underline-offset-4 hover:text-[#D23228] hover:underline"
                              >
                                <span className="tabular-nums text-[#D23228]">
                                  {selectedSedeCode}
                                </span>
                                <span>{selectedSedeName}</span>
                              </button>
                            ) : (
                              <span className="font-semibold text-[#525252]">Todas las sedes</span>
                            )}
                          </li>
                          <li>
                            <span
                              aria-current="page"
                              className="inline-flex items-center gap-2 font-bold text-[#111111]"
                            >
                              {selectedLevel !== 'all' ? (
                                <>
                                  <span>Nivel</span>
                                  <LevelBadge level={selectedLevel} variant="red" />
                                </>
                              ) : (
                                <span>Todos los niveles</span>
                              )}
                            </span>
                          </li>
                        </ol>
                      </nav>

                      <span className="text-[#A3A3A3]" aria-hidden="true">·</span>
                      <span className="text-[0.8125rem] font-semibold text-[#525252] tabular-nums">
                        {filteredPhotos.length}{' '}
                        {filteredPhotos.length === 1 ? 'fotografía' : 'fotografías'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isBothSelected && (
                        <>
                          <button
                            type="button"
                            onClick={handleChangeSedeFromBreadcrumb}
                            className="rounded-none border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[0.78rem] font-semibold text-[#111111] transition-colors hover:border-[#0E0E0E]"
                          >
                            Cambiar sede
                          </button>
                          <button
                            type="button"
                            onClick={handleChangeLevelFromBreadcrumb}
                            className="rounded-none border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[0.78rem] font-semibold text-[#111111] transition-colors hover:border-[#0E0E0E]"
                          >
                            Cambiar nivel
                          </button>
                        </>
                      )}

                      {isConsolidatedSingle && selectedSede === 'all' && (
                        <button
                          type="button"
                          onClick={() => setShowConsolidated(false)}
                          className="rounded-none border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[0.78rem] font-semibold text-[#111111] transition-colors hover:border-[#0E0E0E]"
                        >
                          Elegir sede
                        </button>
                      )}

                      {isConsolidatedSingle && selectedLevel === 'all' && (
                        <button
                          type="button"
                          onClick={() => setShowConsolidated(false)}
                          className="rounded-none border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[0.78rem] font-semibold text-[#111111] transition-colors hover:border-[#0E0E0E]"
                        >
                          Elegir nivel
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="rounded-none bg-[#0E0E0E] px-3.5 py-1.5 text-[0.78rem] font-semibold text-white transition-colors hover:bg-[#D23228]"
                      >
                        Ver todas
                      </button>
                    </div>
                  </div>
                )}

                {loadError && (
                  <div
                    role="alert"
                    className="mb-8 rounded-none border-l-4 border-[#D23228] bg-[#D23228]/8 px-5 py-4 text-[0.875rem] font-medium text-[#111111]"
                  >
                    {loadError}
                  </div>
                )}

                {isLoadingPhotos ? (
                  <div
                    aria-label="Cargando fotografías de la galería"
                    className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    {[0, 1, 2, 3, 4, 5].map((item) => (
                      <div
                        key={item}
                        className="rounded-none border border-[#E5E5E5] bg-white animate-pulse"
                      >
                        <div className="aspect-[3/2] w-full bg-[#F4F4F4]" />
                        <div className="border-t border-[#E5E5E5] px-4 py-3.5 flex items-center justify-between gap-3">
                          <div className="space-y-2 flex-1">
                            <div className="h-3.5 w-1/2 bg-[#E5E5E5]" />
                            <div className="h-3 w-2/3 bg-[#F4F4F4]" />
                          </div>
                          <div className="h-6 w-12 rounded-full bg-[#F4F4F4]" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredPhotos.length > 0 ? (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredPhotos.map((photo, index) => (
                      <GalleryCard
                        key={photo.id}
                        photo={photo}
                        index={index}
                        onOpen={setActivePhotoIndex}
                      />
                    ))}
                  </div>
                ) : (
                  /* Estado vacío elegante */
                  <div className="mx-auto max-w-2xl rounded-none border border-[#E5E5E5] bg-[#F4F4F4] px-6 py-16 text-center sm:px-12">
                    <div className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-none bg-[#0E0E0E] text-white">
                      <Camera className="h-5 w-5" aria-hidden="true" />
                    </div>

                    <Eyebrow className="justify-center">Sin fotografías publicadas aún</Eyebrow>

                    <h2 className="editorial-section-title mt-4 font-extrabold text-[#111111]">
                      {hasActiveFilters ? (
                        <>
                          Próximamente en{' '}
                          <span className="editorial-serif-accent text-[#D23228]">
                            esta selección.
                          </span>
                        </>
                      ) : (
                        <>
                          Galería en{' '}
                          <span className="editorial-serif-accent text-[#D23228]">
                            preparación.
                          </span>
                        </>
                      )}
                    </h2>

                    <p className="mx-auto mt-3 max-w-md text-[0.9375rem] text-[#525252] leading-relaxed">
                      {hasActiveFilters ? (
                        <>
                          Aún no se han cargado fotografías para{' '}
                          <strong className="font-semibold text-[#111111]">
                            {isBothSelected
                              ? `${selectedSedeName} · Nivel ${selectedLevel}`
                              : selectedSedeName || `Nivel ${selectedLevel}`}
                          </strong>
                          . Nuestro equipo fotográfico actualiza la galería por lotes tras cada
                          ceremonia.
                        </>
                      ) : (
                        <>
                          Nuestro equipo fotográfico aún está publicando los primeros lotes de la
                          clausura. Vuelve pronto para explorar y descargar tus fotografías en
                          máxima calidad.
                        </>
                      )}
                    </p>

                    {hasActiveFilters && (
                      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                        {isBothSelected && (
                          <>
                            <button
                              type="button"
                              onClick={handleChangeSedeFromBreadcrumb}
                              className="rounded-none border border-[#0E0E0E] bg-white px-5 py-3 text-[0.875rem] font-semibold text-[#111111] transition-colors hover:bg-[#0E0E0E] hover:text-white"
                            >
                              Cambiar sede
                            </button>
                            <button
                              type="button"
                              onClick={handleChangeLevelFromBreadcrumb}
                              className="rounded-none border border-[#0E0E0E] bg-white px-5 py-3 text-[0.875rem] font-semibold text-[#111111] transition-colors hover:bg-[#0E0E0E] hover:text-white"
                            >
                              Cambiar nivel
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex items-center gap-2.5 rounded-none bg-[#0E0E0E] px-6 py-3 text-[0.875rem] font-semibold text-white transition-colors hover:bg-[#D23228]"
                        >
                          <span>Ver todas las fotografías</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <Footer />

      <PhotoLightbox
        photos={filteredPhotos}
        activeIndex={activePhotoIndex}
        onChangeIndex={setActivePhotoIndex}
        onClose={() => setActivePhotoIndex(null)}
      />
    </div>
  );
}
