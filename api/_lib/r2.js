/**
 * Cliente S3-compatible para Cloudflare R2 (solo backend `/api`).
 * Nunca importa ni expone credenciales al frontend.
 */

import { S3Client } from '@aws-sdk/client-s3';
import crypto from 'node:crypto';

export const ALLOWED_SEDES = new Set([
  'acacias-avenida',
  'acacias-centro',
  'cubarral',
  'granada',
  'san-jose-del-guaviare',
  'villanueva',
  'arauca',
]);

export const ALLOWED_LEVELS = new Set(['Kids', 'A1', 'A2', 'B1', 'B2', 'C1']);

export const ALLOWED_ORIGINAL_TYPES = new Set(['image/jpeg', 'image/png']);
export const KEY_PREFIX = 'clausura/';

let cachedClient = null;

function cleanUrl(value = '') {
  return value.trim().replace(/\/+$/, '');
}

export function getR2Config() {
  const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
  const bucketName = (process.env.R2_BUCKET_NAME || '').trim();
  const endpoint = cleanUrl(
    process.env.R2_ENDPOINT || (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '')
  );
  const publicUrl = cleanUrl(process.env.R2_PUBLIC_URL || '');
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();

  if (!bucketName || !endpoint || !publicUrl || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Faltan variables de entorno de Cloudflare R2 (R2_BUCKET_NAME, R2_ENDPOINT, R2_PUBLIC_URL, R2_ACCESS_KEY_ID o R2_SECRET_ACCESS_KEY).'
    );
  }

  return {
    accountId,
    bucketName,
    endpoint,
    publicUrl,
    accessKeyId,
    secretAccessKey,
  };
}

export function getR2Client() {
  const config = getR2Config();
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }
  return { client: cachedClient, config };
}

export function sanitizeFileName(fileName = 'foto.jpg') {
  const base = String(fileName).replace(/\\/g, '/').split('/').pop() || 'foto.jpg';
  const cleaned = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^\.+/, '');

  return cleaned || 'foto.jpg';
}

export function buildObjectKeys({ sedeId, level, fileName }) {
  const safeName = sanitizeFileName(fileName);
  const dotIndex = safeName.lastIndexOf('.');
  const baseName = dotIndex > 0 ? safeName.slice(0, dotIndex) : safeName;
  const extension = dotIndex > 0 ? safeName.slice(dotIndex).toLowerCase() : '.jpg';
  const uniquePrefix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  const safeLevelSlug = level.toLowerCase();

  return {
    safeName,
    originalKey: `${KEY_PREFIX}${sedeId}/${safeLevelSlug}/originals/${uniquePrefix}-${baseName}${extension}`,
    previewKey: `${KEY_PREFIX}${sedeId}/${safeLevelSlug}/previews/${uniquePrefix}-${baseName}.webp`,
  };
}

export function isValidGalleryKey(key) {
  return (
    typeof key === 'string' &&
    key.startsWith(KEY_PREFIX) &&
    !key.includes('..') &&
    !key.includes('\\') &&
    key.length < 512
  );
}

export function buildPublicAssetUrl(publicUrl, key) {
  const encodedKey = key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${cleanUrl(publicUrl)}/${encodedKey}`;
}
