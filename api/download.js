/**
 * GET /api/download?key=clausura/...&name=FotoOriginal.jpg
 * Redirige (302) a una URL firmada temporal de Cloudflare R2 con
 * `Content-Disposition: attachment` para forzar descarga directa sin pérdida
 * de calidad en cualquier navegador (incluyendo iOS/Safari) sin consumir ancho
 * de banda de Vercel.
 */

import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getR2Client, isValidGalleryKey, sanitizeFileName } from './_lib/r2.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método no permitido. Usa GET.' });
  }

  const key = typeof req.query?.key === 'string' ? req.query.key.trim() : '';
  const requestedName = typeof req.query?.name === 'string' ? req.query.name.trim() : '';

  if (!isValidGalleryKey(key)) {
    return res.status(400).json({ error: 'Clave de archivo inválida.' });
  }

  const fallbackName = key.split('/').pop() || 'SEN-Idiomas-Clausura.jpg';
  const safeFileName = sanitizeFileName(requestedName || fallbackName);

  try {
    const { client, config } = getR2Client();

    const command = new GetObjectCommand({
      Bucket: config.bucketName,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${safeFileName}"`,
    });

    const signedDownloadUrl = await getSignedUrl(client, command, { expiresIn: 120 });

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Location', signedDownloadUrl);
    return res.status(302).end();
  } catch (error) {
    console.error('[api/download] Error:', error);
    return res.status(500).json({
      error: 'No se pudo generar el enlace de descarga en máxima calidad.',
    });
  }
}
