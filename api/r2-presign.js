/**
 * POST /api/r2-presign
 * Genera URLs prefirmadas (PUT) de Cloudflare R2 para subir directamente desde el navegador:
 * 1) Vista previa comprimida WebP (`previewUploadUrl`)
 * 2) Archivo original en máxima calidad intacto (`originalUploadUrl`)
 *
 * Requiere cabecera `Authorization: Bearer <Firebase ID Token>` del usuario `ADMIN_UID`.
 */

import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { parseJsonBody, verifyAdminRequest } from './_lib/auth.js';
import {
  ALLOWED_LEVELS,
  ALLOWED_ORIGINAL_TYPES,
  ALLOWED_SEDES,
  buildObjectKeys,
  buildPublicAssetUrl,
  getR2Client,
} from './_lib/r2.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido. Usa POST.' });
  }

  const authResult = await verifyAdminRequest(req);
  if (!authResult.ok) {
    return res.status(authResult.status).json({ error: authResult.error });
  }

  let body;
  try {
    body = await parseJsonBody(req);
  } catch {
    return res.status(400).json({ error: 'El cuerpo JSON de la solicitud no es válido.' });
  }

  const {
    sedeId,
    level,
    fileName,
    originalContentType = 'image/jpeg',
    previewContentType = 'image/webp',
  } = body || {};

  if (!ALLOWED_SEDES.has(sedeId)) {
    return res.status(400).json({ error: `Sede inválida: "${sedeId}".` });
  }

  if (!ALLOWED_LEVELS.has(level)) {
    return res.status(400).json({ error: `Nivel inválido: "${level}".` });
  }

  if (!fileName || typeof fileName !== 'string') {
    return res.status(400).json({ error: 'Debes indicar el nombre de archivo (`fileName`).' });
  }

  const normalizedOriginalType = ALLOWED_ORIGINAL_TYPES.has(originalContentType)
    ? originalContentType
    : 'image/jpeg';

  const normalizedPreviewType = previewContentType === 'image/webp' ? 'image/webp' : 'image/jpeg';

  try {
    const { client, config } = getR2Client();
    const { originalKey, previewKey } = buildObjectKeys({ sedeId, level, fileName });

    const originalCommand = new PutObjectCommand({
      Bucket: config.bucketName,
      Key: originalKey,
      ContentType: normalizedOriginalType,
    });

    const previewCommand = new PutObjectCommand({
      Bucket: config.bucketName,
      Key: previewKey,
      ContentType: normalizedPreviewType,
    });

    const [originalUploadUrl, previewUploadUrl] = await Promise.all([
      getSignedUrl(client, originalCommand, { expiresIn: 300 }),
      getSignedUrl(client, previewCommand, { expiresIn: 300 }),
    ]);

    return res.status(200).json({
      originalUploadUrl,
      previewUploadUrl,
      originalKey,
      previewKey,
      originalContentType: normalizedOriginalType,
      previewContentType: normalizedPreviewType,
      originalUrl: buildPublicAssetUrl(config.publicUrl, originalKey),
      previewUrl: buildPublicAssetUrl(config.publicUrl, previewKey),
    });
  } catch (error) {
    console.error('[api/r2-presign] Error:', error);
    return res.status(500).json({
      error: error?.message || 'Error al generar las URLs prefirmadas en Cloudflare R2.',
    });
  }
}
