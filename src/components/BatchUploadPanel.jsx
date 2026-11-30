import { useEffect, useId, useMemo, useRef, useState } from 'react';
import imageCompression from 'browser-image-compression';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { LEVELS, SEDES, UPLOAD_CONFIG, getSedeName } from '../config/institute';
import { hasDuplicatePhoto, saveProcessedPhoto } from '../services/photoService';
import { formatBytes, normalizeFileName } from '../utils/formatters';
import Eyebrow from './Eyebrow';
import LevelBadge from './LevelBadge';

function readImageDimensions(file) {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth || 1500, height: img.naturalHeight || 1000 };
      URL.revokeObjectURL(objectUrl);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ width: 1500, height: 1000 });
    };
    img.src = objectUrl;
  });
}

const STAGE_LABELS = {
  compressing: 'Comprimiendo WebP',
  presigning: 'Autorizando R2',
  uploading: 'Subiendo a R2',
  saving: 'Guardando registro',
};

export default function BatchUploadPanel({ existingPhotos }) {
  const [selectedSede, setSelectedSede] = useState(SEDES[0].id);
  const [selectedLevel, setSelectedLevel] = useState(LEVELS[0]);
  const [queue, setQueue] = useState([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [rejectedMessage, setRejectedMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({
    current: 0,
    total: 0,
    completedCount: 0,
    failedCount: 0,
    savedBytes: 0,
    doneBanner: '',
  });

  const fileInputRef = useRef(null);
  const queueRef = useRef([]);
  const progressLabelId = useId();
  const sedeSelectId = useId();

  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  // Limpia ObjectURLs temporales al desmontar
  useEffect(() => {
    return () => {
      queueRef.current.forEach((item) => {
        if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
      });
    };
  }, []);

  // Re-evalúa duplicados en tiempo real contra Cloud Firestore y la cola actual
  const annotatedQueue = useMemo(() => {
    const seenInQueue = new Map();
    return queue.map((item) => {
      const key = normalizeFileName(item.file.name);
      const countInQueue = seenInQueue.get(key) || 0;
      seenInQueue.set(key, countInQueue + 1);

      const existsInGallery =
        item.status !== 'done' &&
        hasDuplicatePhoto({
          fileName: item.file.name,
          sedeId: selectedSede,
          level: selectedLevel,
          photos: existingPhotos,
        });

      const isDuplicateInQueue = countInQueue > 0;

      return {
        ...item,
        existsInGallery,
        isDuplicateInQueue,
        hasDuplicateWarning: existsInGallery || isDuplicateInQueue,
      };
    });
  }, [queue, selectedSede, selectedLevel, existingPhotos]);

  const pendingItems = useMemo(
    () => annotatedQueue.filter((item) => item.status === 'pending' || item.status === 'error'),
    [annotatedQueue]
  );

  const duplicateCount = useMemo(
    () => annotatedQueue.filter((item) => item.hasDuplicateWarning).length,
    [annotatedQueue]
  );

  const addFilesToQueue = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const validFiles = [];
    const rejectedNames = [];

    for (const file of incoming) {
      const lowerName = file.name.toLowerCase();
      const isSupportedMime = UPLOAD_CONFIG.acceptedTypes.includes(file.type);
      const isSupportedExt = /\.(jpe?g|png)$/i.test(lowerName);

      if (isSupportedMime || isSupportedExt) {
        validFiles.push(file);
      } else {
        rejectedNames.push(file.name);
      }
    }

    if (rejectedNames.length > 0) {
      setRejectedMessage(
        `Formato no admitido (${rejectedNames.slice(0, 3).join(', ')}${
          rejectedNames.length > 3 ? '…' : ''
        }). Usa únicamente ${UPLOAD_CONFIG.acceptedExtensionsLabel}.`
      );
    } else {
      setRejectedMessage('');
    }

    if (validFiles.length > 0) {
      setUploadProgress((prev) => ({ ...prev, doneBanner: '' }));
      const newEntries = validFiles.map((file) => ({
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        file,
        thumbUrl: URL.createObjectURL(file),
        status: 'pending', // pending | compressing | presigning | uploading | saving | done | error
        previewSizeBytes: null,
        errorMessage: '',
      }));
      setQueue((prev) => [...prev, ...newEntries]);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragActive(false);
    if (isUploading) return;
    addFilesToQueue(event.dataTransfer.files);
  };

  const handleRemoveItem = (id) => {
    setQueue((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.thumbUrl) URL.revokeObjectURL(target.thumbUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleRemoveDuplicates = () => {
    const duplicateIds = new Set(
      annotatedQueue.filter((item) => item.hasDuplicateWarning).map((item) => item.id)
    );
    setQueue((prev) => {
      prev.forEach((item) => {
        if (duplicateIds.has(item.id) && item.thumbUrl) {
          URL.revokeObjectURL(item.thumbUrl);
        }
      });
      return prev.filter((item) => !duplicateIds.has(item.id));
    });
  };

  const handleClearQueue = () => {
    setQueue((prev) => {
      prev.forEach((item) => {
        if (item.thumbUrl) URL.revokeObjectURL(item.thumbUrl);
      });
      return [];
    });
    setRejectedMessage('');
    setUploadProgress({
      current: 0,
      total: 0,
      completedCount: 0,
      failedCount: 0,
      savedBytes: 0,
      doneBanner: '',
    });
  };

  const handleUploadBatch = async () => {
    if (isUploading || pendingItems.length === 0) return;

    const batchTargets = [...pendingItems];
    setIsUploading(true);
    setUploadProgress({
      current: 0,
      total: batchTargets.length,
      completedCount: 0,
      failedCount: 0,
      savedBytes: 0,
      doneBanner: '',
    });

    let completedCount = 0;
    let failedCount = 0;
    let totalSavedInBatch = 0;

    for (let i = 0; i < batchTargets.length; i += 1) {
      const entry = batchTargets[i];

      setUploadProgress((prev) => ({
        ...prev,
        current: i + 1,
      }));

      setQueue((prev) =>
        prev.map((item) =>
          item.id === entry.id ? { ...item, status: 'compressing', errorMessage: '' } : item
        )
      );

      try {
        const dimensions = await readImageDimensions(entry.file);

        // Genera versión WebP ligera en el navegador (máx. 1600px, sin recortar proporción)
        // manteniendo `entry.file` original intacto para descarga de máxima calidad en R2.
        let compressedWebp;
        try {
          compressedWebp = await imageCompression(entry.file, {
            maxWidthOrHeight: UPLOAD_CONFIG.previewMaxWidthOrHeight,
            maxSizeMB: UPLOAD_CONFIG.previewTargetMaxSizeMB,
            initialQuality: UPLOAD_CONFIG.previewInitialQuality,
            fileType: UPLOAD_CONFIG.previewMimeType,
            useWebWorker: true,
          });
        } catch (compressionError) {
          console.error('[BatchUploadPanel][compress]', {
            fileName: entry.file.name,
            code: compressionError?.code || 'webp-compression-error',
            message: compressionError?.message || String(compressionError),
            rawError: compressionError,
          });
          throw new Error(
            `[Compresión WebP] ${
              compressionError?.message || 'No se pudo comprimir la imagen a WebP en el navegador.'
            }`
          );
        }

        await saveProcessedPhoto({
          originalFile: entry.file,
          previewBlob: compressedWebp,
          sedeId: selectedSede,
          level: selectedLevel,
          width: dimensions.width,
          height: dimensions.height,
          onStageChange: (stage) => {
            setQueue((prev) =>
              prev.map((item) => (item.id === entry.id ? { ...item, status: stage } : item))
            );
          },
        });

        completedCount += 1;
        totalSavedInBatch += Math.max(0, entry.file.size - compressedWebp.size);

        setQueue((prev) =>
          prev.map((item) =>
            item.id === entry.id
              ? { ...item, status: 'done', previewSizeBytes: compressedWebp.size }
              : item
          )
        );
      } catch (error) {
        failedCount += 1;
        console.error('[BatchUploadPanel][upload-item-failed]', {
          fileName: entry.file.name,
          step: error?.step || 'upload',
          code: error?.code || 'unknown',
          message: error?.message || String(error),
        });
        setQueue((prev) =>
          prev.map((item) =>
            item.id === entry.id
              ? {
                  ...item,
                  status: 'error',
                  errorMessage: error?.message || 'Error inesperado al subir la fotografía.',
                }
              : item
          )
        );
      }
    }

    let doneBanner = '';
    if (completedCount > 0 && failedCount === 0) {
      doneBanner = `Lote publicado en Cloudflare R2 y Firestore: ${completedCount} ${
        completedCount === 1 ? 'fotografía publicada' : 'fotografías publicadas'
      } en ${getSedeName(selectedSede)} · ${selectedLevel} (${formatBytes(
        totalSavedInBatch
      )} ahorrados en vistas previas WebP).`;
    } else if (completedCount > 0 && failedCount > 0) {
      doneBanner = `Lote parcial: ${completedCount} publicadas y ${failedCount} con error. Revisa los mensajes en la cola para reintentar.`;
    } else {
      doneBanner = 'No se pudo publicar ninguna fotografía del lote. Revisa el detalle en la cola.';
    }

    setUploadProgress({
      current: batchTargets.length,
      total: batchTargets.length,
      completedCount,
      failedCount,
      savedBytes: totalSavedInBatch,
      doneBanner,
    });

    setIsUploading(false);
  };

  return (
    <section
      aria-labelledby="batch-upload-heading"
      className="rounded-none border border-[#E5E5E5] bg-white"
    >
      <div className="border-b border-[#E5E5E5] px-5 py-6 sm:px-8">
        <Eyebrow>Módulo de Carga Masiva</Eyebrow>
        <h2
          id="batch-upload-heading"
          className="mt-2.5 text-[1.5rem] sm:text-[1.75rem] font-extrabold tracking-tight text-[#111111]"
        >
          Subida por{' '}
          <span className="editorial-serif-accent text-[#D23228]">Lotes.</span>
        </h2>
        <p className="mt-1.5 text-[0.875rem] text-[#525252]">
          Define una sola vez la sede y el nivel, arrastra todas las fotos del grupo y publícalas en
          Cloudflare R2 con vista previa WebP y archivo maestro intacto.
        </p>
      </div>

      <div className="p-5 sm:p-8 space-y-8">
        {/* Paso 1: Sede y Nivel */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-2.5">
            <label
              htmlFor={sedeSelectId}
              className="block text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#111111]"
            >
              Paso 1A · Sede de destino
            </label>
            <select
              id={sedeSelectId}
              value={selectedSede}
              disabled={isUploading}
              onChange={(e) => setSelectedSede(e.target.value)}
              className="w-full rounded-none border border-[#E5E5E5] bg-white px-4 py-3 text-[0.9375rem] font-semibold text-[#111111] transition-colors focus:border-[#0E0E0E] disabled:opacity-60"
            >
              {SEDES.map((sede) => (
                <option key={sede.id} value={sede.id}>
                  {sede.code} — {sede.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            <span className="block text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#111111]">
              Paso 1B · Nivel / Grupo
            </span>
            <div
              role="group"
              aria-label="Seleccionar nivel del lote"
              className="flex flex-wrap items-center gap-2 pt-0.5"
            >
              {LEVELS.map((level) => {
                const isActive = selectedLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    disabled={isUploading}
                    aria-pressed={isActive}
                    onClick={() => setSelectedLevel(level)}
                    className={`rounded-full border px-4 py-2 text-[0.8rem] font-bold uppercase tracking-[0.12em] transition-colors disabled:opacity-60 ${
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
        </div>

        {/* Paso 2: Zona Drag & Drop rectangular amplia */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#111111]">
              Paso 2 · Arrastra o selecciona las fotografías del grupo
            </span>
            <span className="text-[0.75rem] text-[#525252]">
              Destino actual:{' '}
              <strong className="font-semibold text-[#111111]">
                {getSedeName(selectedSede)} · {selectedLevel}
              </strong>
            </span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isUploading) setIsDragActive(true);
            }}
            onDragLeave={() => setIsDragActive(false)}
            onDrop={handleDrop}
            className={`rounded-none border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragActive
                ? 'border-[#D23228] bg-[#D23228]/5'
                : 'border-[#E5E5E5] bg-[#F4F4F4] hover:border-[#0E0E0E]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              multiple
              disabled={isUploading}
              onChange={(e) => {
                addFilesToQueue(e.target.files);
                e.target.value = '';
              }}
              className="sr-only"
              aria-label="Seleccionar múltiples fotografías para subir"
            />

            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-none bg-[#0E0E0E] text-white">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </div>

            <p className="text-[1rem] font-bold text-[#111111]">
              Suelta tus fotografías 3:2 aquí o selecciónalas desde tu equipo
            </p>
            <p className="mt-1.5 text-[0.8125rem] text-[#525252]">
              Admite múltiples archivos {UPLOAD_CONFIG.acceptedExtensionsLabel}. Se generará una
              vista previa WebP (máx. {UPLOAD_CONFIG.previewMaxWidthOrHeight}px) sin recortar
              proporción y se subirá junto con el original a Cloudflare R2.
            </p>

            <div className="mt-5">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-none bg-[#0E0E0E] px-5 py-2.5 text-[0.8125rem] font-semibold text-white transition-colors hover:bg-[#D23228] disabled:opacity-60"
              >
                <span>Elegir archivos</span>
              </button>
            </div>
          </div>

          {rejectedMessage && (
            <div
              role="alert"
              className="rounded-none border-l-4 border-[#D23228] bg-[#D23228]/8 px-4 py-3 text-[0.8125rem] text-[#111111]"
            >
              {rejectedMessage}
            </div>
          )}
        </div>

        {/* Barra de progreso nativa <progress> */}
        {(isUploading || uploadProgress.doneBanner) && (
          <div className="rounded-none border border-[#E5E5E5] bg-[#F4F4F4] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                id={progressLabelId}
                htmlFor="batch-upload-progress"
                className="text-[0.8125rem] font-bold uppercase tracking-[0.14em] text-[#111111]"
              >
                {isUploading
                  ? `Procesando ${uploadProgress.current} de ${uploadProgress.total}...`
                  : 'Proceso de publicación finalizado'}
              </label>
              <span className="text-[0.8125rem] font-bold tabular-nums text-[#D23228]">
                {uploadProgress.total > 0
                  ? `${Math.round((uploadProgress.current / uploadProgress.total) * 100)}%`
                  : '0%'}
              </span>
            </div>

            <progress
              id="batch-upload-progress"
              aria-labelledby={progressLabelId}
              value={uploadProgress.current}
              max={Math.max(1, uploadProgress.total)}
              className="sen-progress"
            />

            <p role="status" aria-live="polite" className="text-[0.8125rem] text-[#525252]">
              {isUploading
                ? 'Comprimiendo WebP en el navegador, subiendo a Cloudflare R2 y registrando en Firestore...'
                : uploadProgress.doneBanner}
            </p>
          </div>
        )}

        {/* Cola previa de archivos */}
        {annotatedQueue.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 border-b border-[#E5E5E5] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h3 className="text-[0.9375rem] font-bold text-[#111111]">
                  Cola del lote ({annotatedQueue.length}{' '}
                  {annotatedQueue.length === 1 ? 'archivo' : 'archivos'})
                </h3>
                {duplicateCount > 0 && (
                  <p className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-[#D23228]">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {duplicateCount}{' '}
                      {duplicateCount === 1
                        ? 'posible duplicado detectado'
                        : 'posibles duplicados detectados'}{' '}
                      para {getSedeName(selectedSede)} · {selectedLevel}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {duplicateCount > 0 && !isUploading && (
                  <button
                    type="button"
                    onClick={handleRemoveDuplicates}
                    className="rounded-none border border-[#D23228] bg-white px-3.5 py-2 text-[0.78rem] font-semibold text-[#D23228] transition-colors hover:bg-[#D23228] hover:text-white"
                  >
                    Quitar duplicados ({duplicateCount})
                  </button>
                )}

                {!isUploading && (
                  <button
                    type="button"
                    onClick={handleClearQueue}
                    className="inline-flex items-center gap-1.5 rounded-none border border-[#E5E5E5] bg-white px-3.5 py-2 text-[0.78rem] font-semibold text-[#525252] transition-colors hover:border-[#0E0E0E] hover:text-[#111111]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Vaciar cola</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isUploading || pendingItems.length === 0}
                  onClick={handleUploadBatch}
                  className="inline-flex items-center gap-2 rounded-none bg-[#D23228] px-5 py-2.5 text-[0.8125rem] font-semibold text-white transition-colors hover:bg-[#B5261D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>
                    {isUploading
                      ? 'Subiendo lote...'
                      : `Subir lote (${pendingItems.length})`}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <ul className="divide-y divide-[#E5E5E5] border border-[#E5E5E5]">
              {annotatedQueue.map((item) => {
                const reductionPct =
                  item.previewSizeBytes && item.file.size > 0
                    ? Math.max(
                        0,
                        Math.round(((item.file.size - item.previewSizeBytes) / item.file.size) * 100)
                      )
                    : null;

                const isInProgress = Boolean(STAGE_LABELS[item.status]);

                return (
                  <li
                    key={item.id}
                    className={`flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                      item.hasDuplicateWarning ? 'bg-[#D23228]/5' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="aspect-[3/2] w-24 shrink-0 overflow-hidden rounded-none border border-[#E5E5E5] bg-[#0E0E0E]">
                        <img
                          src={item.thumbUrl}
                          alt={`Miniatura de ${item.file.name}`}
                          className="h-full w-full object-contain"
                        />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p className="truncate font-mono text-[0.8125rem] font-semibold text-[#111111]">
                          {item.file.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.75rem] text-[#525252]">
                          <span>Original: {formatBytes(item.file.size)}</span>
                          <LevelBadge level={selectedLevel} variant="subtle" />
                          {item.previewSizeBytes !== null && (
                            <span className="font-semibold text-[#111111]">
                              WebP: {formatBytes(item.previewSizeBytes)}{' '}
                              {reductionPct !== null ? `(-${reductionPct}%)` : ''}
                            </span>
                          )}
                        </div>

                        {item.hasDuplicateWarning && (
                          <p className="inline-flex items-center gap-1.5 text-[0.75rem] font-semibold text-[#D23228]">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {item.existsInGallery
                                ? `Alerta de duplicado: "${item.file.name}" ya existe en ${getSedeName(
                                    selectedSede
                                  )} · ${selectedLevel}.`
                                : 'Archivo repetido en esta misma cola.'}
                            </span>
                          </p>
                        )}

                        {item.errorMessage && (
                          <p className="text-[0.75rem] font-semibold text-[#D23228]">
                            {item.errorMessage}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                      {item.status === 'pending' && (
                        <span className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#525252]">
                          Pendiente
                        </span>
                      )}

                      {isInProgress && (
                        <span className="inline-flex items-center gap-1.5 text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#D23228]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          <span>{STAGE_LABELS[item.status]}</span>
                        </span>
                      )}

                      {item.status === 'done' && (
                        <span className="inline-flex items-center gap-1.5 text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#111111]">
                          <CheckCircle2 className="h-4 w-4 text-[#D23228]" aria-hidden="true" />
                          <span>Publicada</span>
                        </span>
                      )}

                      {item.status === 'error' && (
                        <span className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#D23228]">
                          Error
                        </span>
                      )}

                      {!isUploading && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          aria-label={`Quitar ${item.file.name} de la cola`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-[#E5E5E5] bg-white text-[#525252] transition-colors hover:border-[#D23228] hover:text-[#D23228]"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
