/**
 * Servicio de fotografías en la nube — SEN Idiomas (Fase 2).
 * - Metadatos y lectura en tiempo real: Cloud Firestore (colección exclusiva `fotos`).
 * - Almacenamiento de originales sin pérdida y vistas previas WebP: Cloudflare R2
 *   mediante URLs prefirmadas generadas en `/api/r2-presign` y borrado en `/api/r2-delete`.
 * - Descargas directas en máxima calidad: `/api/download` (302 a URL firmada de R2 con
 *   `Content-Disposition: attachment` y cero costo de egreso en Vercel).
 */

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { normalizeFileName } from '../utils/formatters';
import { getAuthToken } from './authService';

const PHOTOS_COLLECTION = 'fotos';

let latestPhotosCache = [];

function createStepError(step, code, message, cause) {
  const err = new Error(`[${step}] ${message}`);
  err.step = step;
  err.code = code || 'unknown';
  if (cause) err.cause = cause;
  return err;
}

function logStepError(step, error, extra = {}) {
  console.error(`[photoService][${step}]`, {
    code: error?.code || 'unknown',
    message: error?.message || String(error),
    ...extra,
    rawError: error,
  });
}

function mapPhotoDoc(snapshotDoc) {
  const data = snapshotDoc.data() || {};
  let uploadedAt = data.uploadedAt || null;

  if (!uploadedAt && data.createdAt && typeof data.createdAt.toDate === 'function') {
    uploadedAt = data.createdAt.toDate().toISOString();
  }

  return {
    id: snapshotDoc.id,
    fileName: data.fileName || 'fotografia.jpg',
    normalizedFileName: data.normalizedFileName || normalizeFileName(data.fileName || ''),
    sedeId: data.sedeId || '',
    level: data.level || '',
    previewUrl: data.previewUrl || data.originalUrl || '',
    originalUrl: data.originalUrl || data.previewUrl || '',
    previewKey: data.previewKey || '',
    originalKey: data.originalKey || '',
    originalSizeBytes: Number(data.originalSizeBytes) || 0,
    previewSizeBytes: Number(data.previewSizeBytes) || 0,
    width: Number(data.width) || 1500,
    height: Number(data.height) || 1000,
    uploadedAt: uploadedAt || new Date().toISOString(),
  };
}

/**
 * Suscripción en tiempo real a la colección `fotos` de Cloud Firestore.
 */
export function subscribePhotos(listener, onError) {
  const photosQuery = query(
    collection(db, PHOTOS_COLLECTION),
    orderBy('uploadedAt', 'desc')
  );

  return onSnapshot(
    photosQuery,
    (snapshot) => {
      const photos = snapshot.docs.map(mapPhotoDoc);
      latestPhotosCache = photos;
      listener(photos);
    },
    (error) => {
      logStepError('firestore-read', error, { collection: PHOTOS_COLLECTION });
      if (typeof onError === 'function') {
        onError(error);
      }
    }
  );
}

export async function listPhotos({ sedeId = 'all', level = 'all' } = {}) {
  try {
    const photosQuery = query(
      collection(db, PHOTOS_COLLECTION),
      orderBy('uploadedAt', 'desc')
    );
    const snapshot = await getDocs(photosQuery);
    const allPhotos = snapshot.docs.map(mapPhotoDoc);
    latestPhotosCache = allPhotos;

    return allPhotos.filter((photo) => {
      const matchesSede = sedeId === 'all' || photo.sedeId === sedeId;
      const matchesLevel = level === 'all' || photo.level === level;
      return matchesSede && matchesLevel;
    });
  } catch (error) {
    logStepError('firestore-list', error, { collection: PHOTOS_COLLECTION });
    throw createStepError(
      'Firestore lectura',
      error?.code || 'firestore-read-error',
      `${error?.code ? `(${error.code}) ` : ''}${error?.message || 'Error al consultar la colección fotos.'}`,
      error
    );
  }
}

export function getPhotosSnapshot() {
  return [...latestPhotosCache];
}

export function hasDuplicatePhoto({ fileName, sedeId, level, photos = latestPhotosCache }) {
  const target = normalizeFileName(fileName);
  return photos.some(
    (photo) =>
      photo.sedeId === sedeId &&
      photo.level === level &&
      normalizeFileName(photo.fileName) === target
  );
}

async function uploadBlobToPresignedUrl(uploadUrl, blob, contentType, assetKind) {
  let response;
  try {
    response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
      },
      body: blob,
    });
  } catch (networkError) {
    const err = createStepError(
      `Subida PUT a R2 (${assetKind})`,
      networkError?.code || 'r2-put-network-or-cors',
      `Falló la conexión o política CORS al subir ${assetKind} a Cloudflare R2: ${networkError?.message || 'Failed to fetch'}`,
      networkError
    );
    logStepError('r2-put', err, { assetKind, contentType });
    throw err;
  }

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    const detail = responseText ? ` — ${responseText.slice(0, 180)}` : '';
    const err = createStepError(
      `Subida PUT a R2 (${assetKind})`,
      `r2-http-${response.status}`,
      `Cloudflare R2 rechazó el PUT de ${assetKind} (HTTP ${response.status} ${response.statusText})${detail}`
    );
    logStepError('r2-put', err, { assetKind, status: response.status, responseText });
    throw err;
  }
}

async function deleteKeysFromR2(keys, token) {
  const cleanKeys = keys.filter(Boolean);
  if (cleanKeys.length === 0) return;

  let response;
  try {
    response = await fetch('/api/r2-delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ keys: cleanKeys }),
    });
  } catch (networkError) {
    const err = createStepError(
      'API /api/r2-delete',
      networkError?.code || 'r2-delete-network-error',
      `No se pudo contactar /api/r2-delete: ${networkError?.message || 'Error de red'}`,
      networkError
    );
    logStepError('r2-delete', err, { keys: cleanKeys });
    throw err;
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = createStepError(
      'API /api/r2-delete',
      `api-http-${response.status}`,
      payload?.error || `Error eliminando archivos en Cloudflare R2 (HTTP ${response.status}).`
    );
    logStepError('r2-delete', err, { status: response.status, keys: cleanKeys });
    throw err;
  }
}

/**
 * Flujo completo de publicación por archivo:
 * 1. Obtiene token de Firebase y solicita URLs prefirmadas a `/api/r2-presign`.
 * 2. Sube el WebP comprimido y el archivo original intacto directo a Cloudflare R2 vía PUT.
 * 3. Guarda el documento en la colección `fotos` de Cloud Firestore.
 *    Si Firestore falla tras subir a R2, invoca `/api/r2-delete` automáticamente para no dejar huérfanos.
 */
export async function saveProcessedPhoto({
  originalFile,
  previewBlob,
  sedeId,
  level,
  width = 1500,
  height = 1000,
  onStageChange,
}) {
  // Paso A: Obtener Firebase ID Token y pedir presign a /api/r2-presign
  onStageChange?.('presigning');
  let token;
  try {
    token = await getAuthToken();
  } catch (authError) {
    logStepError('auth-token', authError, { fileName: originalFile?.name });
    throw createStepError(
      'Autenticación Firebase',
      authError?.code || 'auth-token-error',
      authError?.message || 'No se pudo obtener el token de sesión.',
      authError
    );
  }

  const originalContentType = originalFile.type || 'image/jpeg';
  const previewContentType = previewBlob.type || 'image/webp';

  let presignResponse;
  try {
    presignResponse = await fetch('/api/r2-presign', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        sedeId,
        level,
        fileName: originalFile.name,
        originalContentType,
        previewContentType,
      }),
    });
  } catch (networkError) {
    const err = createStepError(
      'API /api/r2-presign',
      networkError?.code || 'presign-network-error',
      `No se pudo conectar con /api/r2-presign: ${networkError?.message || 'Error de red'}`,
      networkError
    );
    logStepError('r2-presign', err, { fileName: originalFile.name });
    throw err;
  }

  const presignData = await presignResponse.json().catch(() => ({}));
  if (!presignResponse.ok) {
    const err = createStepError(
      'API /api/r2-presign',
      `presign-http-${presignResponse.status}`,
      presignData?.error || `El servidor rechazó /api/r2-presign (HTTP ${presignResponse.status}).`
    );
    logStepError('r2-presign', err, {
      status: presignResponse.status,
      fileName: originalFile.name,
      payload: presignData,
    });
    throw err;
  }

  // Paso B: Subida PUT directa a Cloudflare R2 (WebP + original intacto)
  onStageChange?.('uploading');
  const uploadedKeys = [];

  try {
    await uploadBlobToPresignedUrl(
      presignData.previewUploadUrl,
      previewBlob,
      presignData.previewContentType || previewContentType,
      'vista previa WebP'
    );
    uploadedKeys.push(presignData.previewKey);

    await uploadBlobToPresignedUrl(
      presignData.originalUploadUrl,
      originalFile,
      presignData.originalContentType || originalContentType,
      'archivo original'
    );
    uploadedKeys.push(presignData.originalKey);
  } catch (r2UploadError) {
    // Si alcanzó a subir uno de los dos archivos antes de fallar el segundo, limpiamos el huérfano
    if (uploadedKeys.length > 0) {
      await deleteKeysFromR2(uploadedKeys, token).catch((cleanupError) => {
        logStepError('r2-rollback-cleanup', cleanupError, { uploadedKeys });
      });
    }
    throw r2UploadError;
  }

  // Paso C: Escritura de metadatos en la colección `fotos` de Cloud Firestore
  onStageChange?.('saving');
  const uploadedAt = new Date().toISOString();

  const docData = {
    fileName: originalFile.name,
    normalizedFileName: normalizeFileName(originalFile.name),
    sedeId,
    level,
    previewUrl: presignData.previewUrl,
    originalUrl: presignData.originalUrl,
    previewKey: presignData.previewKey,
    originalKey: presignData.originalKey,
    originalSizeBytes: originalFile.size,
    previewSizeBytes: previewBlob.size,
    width,
    height,
    uploadedAt,
    uploadedBy: auth.currentUser?.uid || null,
    createdAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, PHOTOS_COLLECTION), docData);
    return {
      id: docRef.id,
      ...docData,
    };
  } catch (firestoreError) {
    logStepError('firestore-write', firestoreError, {
      collection: PHOTOS_COLLECTION,
      uid: auth.currentUser?.uid || null,
      fileName: originalFile.name,
    });

    // Rollback automático en Cloudflare R2 para evitar archivos huérfanos en el bucket
    try {
      await deleteKeysFromR2([presignData.originalKey, presignData.previewKey], token);
    } catch (cleanupError) {
      logStepError('r2-rollback-after-firestore-fail', cleanupError, {
        keys: [presignData.originalKey, presignData.previewKey],
      });
    }

    throw createStepError(
      `Firestore (${PHOTOS_COLLECTION})`,
      firestoreError?.code || 'firestore-write-error',
      `${firestoreError?.code ? `(${firestoreError.code}) ` : ''}${
        firestoreError?.message || 'Error al guardar metadatos en Cloud Firestore.'
      } Se limpiaron los archivos temporales en R2.`,
      firestoreError
    );
  }
}

/**
 * Alias semántico para subir un lote completo secuencialmente desde el panel o scripts.
 */
export async function uploadPhotoBatch(items, callbacks = {}) {
  const results = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    try {
      const saved = await saveProcessedPhoto({
        ...item,
        onStageChange: (stage) => callbacks.onStageChange?.(item, stage, i),
      });
      results.push({ ok: true, item, saved });
      callbacks.onItemSuccess?.(item, saved, i);
    } catch (error) {
      results.push({ ok: false, item, error });
      callbacks.onItemError?.(item, error, i);
    }
  }
  return results;
}

/**
 * Elimina una fotografía tanto de Cloudflare R2 (original + vista previa WebP)
 * como su documento en la colección `fotos` de Cloud Firestore.
 */
export async function deletePhoto(photoOrId) {
  const target =
    typeof photoOrId === 'string'
      ? latestPhotosCache.find((item) => item.id === photoOrId)
      : photoOrId;

  if (!target?.id) {
    throw createStepError('Eliminar fotografía', 'not-found', 'No se encontró la fotografía seleccionada.');
  }

  const token = await getAuthToken();
  const keysToDelete = [target.originalKey, target.previewKey].filter(Boolean);

  if (keysToDelete.length > 0) {
    await deleteKeysFromR2(keysToDelete, token);
  }

  try {
    await deleteDoc(doc(db, PHOTOS_COLLECTION, target.id));
    return true;
  } catch (firestoreError) {
    logStepError('firestore-delete', firestoreError, {
      collection: PHOTOS_COLLECTION,
      photoId: target.id,
    });
    throw createStepError(
      `Firestore (${PHOTOS_COLLECTION})`,
      firestoreError?.code || 'firestore-delete-error',
      `${firestoreError?.code ? `(${firestoreError.code}) ` : ''}${
        firestoreError?.message || 'No se pudo borrar el documento en Cloud Firestore.'
      }`,
      firestoreError
    );
  }
}

export function getGalleryStats(photos = latestPhotosCache) {
  const uniqueSedes = new Set(photos.map((photo) => photo.sedeId).filter(Boolean));
  const totalOriginalBytes = photos.reduce((acc, item) => acc + (item.originalSizeBytes || 0), 0);
  const totalPreviewBytes = photos.reduce((acc, item) => acc + (item.previewSizeBytes || 0), 0);
  const savedBytes = Math.max(0, totalOriginalBytes - totalPreviewBytes);
  const savedPercentage =
    totalOriginalBytes > 0 ? Math.round((savedBytes / totalOriginalBytes) * 100) : 0;

  return {
    totalPhotos: photos.length,
    sedesWithPhotos: uniqueSedes.size,
    totalOriginalBytes,
    totalPreviewBytes,
    savedBytes,
    savedPercentage,
    lastBatchUploadedAt: photos[0]?.uploadedAt || null,
  };
}

/**
 * Descarga el archivo maestro original sin pérdida de calidad.
 * Usa `/api/download` para redirigir directo a Cloudflare R2 con
 * `Content-Disposition: attachment` (descarga garantizada en todos los navegadores).
 */
export async function downloadOriginalPhoto(photo) {
  if (!photo) return;

  const downloadName = photo.fileName || `SEN-Idiomas-${photo.id}.jpg`;

  if (photo.originalKey) {
    const endpoint = `/api/download?key=${encodeURIComponent(
      photo.originalKey
    )}&name=${encodeURIComponent(downloadName)}`;

    const anchor = document.createElement('a');
    anchor.href = endpoint;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return;
  }

  if (!photo.originalUrl) return;

  try {
    const response = await fetch(photo.originalUrl);
    if (!response.ok) throw new Error('No se pudo obtener el archivo original.');
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  } catch (error) {
    logStepError('download-fallback', error, { fileName: downloadName });
    const anchor = document.createElement('a');
    anchor.href = photo.originalUrl;
    anchor.download = downloadName;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
}
