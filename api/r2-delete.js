/**
 * POST /api/r2-delete
 * Elimina de Cloudflare R2 los objetos asociados a una fotografía (original + vista previa WebP).
 *
 * Requiere cabecera `Authorization: Bearer <Firebase ID Token>` del usuario `ADMIN_UID`.
 */

import { DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { parseJsonBody, verifyAdminRequest } from './_lib/auth.js';
import { getR2Client, isValidGalleryKey } from './_lib/r2.js';

export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'POST, DELETE');
    return res.status(405).json({ error: 'Método no permitido. Usa POST o DELETE.' });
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

  const rawKeys = Array.isArray(body?.keys) ? body.keys : [];
  const validKeys = [...new Set(rawKeys.filter(isValidGalleryKey))];

  if (validKeys.length === 0) {
    return res.status(400).json({ error: 'No se proporcionaron claves válidas de R2 para eliminar.' });
  }

  try {
    const { client, config } = getR2Client();

    await client.send(
      new DeleteObjectsCommand({
        Bucket: config.bucketName,
        Delete: {
          Objects: validKeys.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );

    return res.status(200).json({ deletedKeys: validKeys });
  } catch (error) {
    console.error('[api/r2-delete] Error:', error);
    return res.status(500).json({
      error: error?.message || 'No se pudieron eliminar los archivos en Cloudflare R2.',
    });
  }
}
