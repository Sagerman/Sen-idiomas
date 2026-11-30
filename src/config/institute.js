/**
 * Configuración centralizada de SEN Idiomas
 * Modifica aquí sedes, niveles o datos institucionales para reflejar cambios en toda la galería.
 */

export const INSTITUTE_INFO = {
  name: 'SEN Idiomas',
  shortName: 'SEN',
  tagline: 'Formación bilingüe con presencia regional, metodología comunicativa y acompañamiento cercano en cada etapa de aprendizaje.',
  announcement: 'GALERÍA OFICIAL DE CLAUSURA • DESCARGA TUS FOTOS EN MÁXIMA CALIDAD',
  legalFooter: 'Institución de Educación para el Trabajo y el Desarrollo Humano.',
  edition: 'Clausura de Grados 2026',
  contact: {
    phoneDisplay: '+57 320 321 6119',
    phoneHref: 'tel:+573203216119',
    email: 'sen_english@hotmail.com',
    emailHref: 'mailto:sen_english@hotmail.com',
    schedule: 'Lun — Sáb · 8:00 a.m. — 8:00 p.m.',
    website: 'https://senidiomas.com',
  },
  logos: {
    color: '/logo-sen-color.png',
    white: '/logo-sen-blanco.png',
  },
};

export const SEDES = [
  { id: 'acacias-avenida', code: '01', name: 'Acacías · Avenida', region: 'Meta' },
  { id: 'acacias-centro', code: '02', name: 'Acacías · Centro', region: 'Meta' },
  { id: 'cubarral', code: '03', name: 'Cubarral', region: 'Meta' },
  { id: 'granada', code: '04', name: 'Granada', region: 'Meta' },
  { id: 'san-jose-del-guaviare', code: '05', name: 'San José del Guaviare', region: 'Guaviare' },
  { id: 'villanueva', code: '06', name: 'Villanueva', region: 'Casanare' },
  { id: 'arauca', code: '07', name: 'Arauca', region: 'Arauca' },
];

export const LEVELS = ['Kids', 'A1', 'A2', 'B1', 'B2', 'C1'];

export const TICKER_ITEMS = [
  'CLAUSURA DE GRADOS',
  '7 SEDES REGIONALES',
  'DESCARGA ORIGINAL',
  'COMUNIDAD SEN',
  'KIDS · A1 — C1',
  'SIN PÉRDIDA DE CALIDAD',
];

export const UPLOAD_CONFIG = {
  acceptedTypes: ['image/jpeg', 'image/png'],
  acceptedExtensionsLabel: 'JPG, JPEG o PNG',
  previewMaxWidthOrHeight: 1600,
  previewTargetMaxSizeMB: 0.45,
  previewInitialQuality: 0.84,
  previewMimeType: 'image/webp',
};

export function getSedeById(sedeId) {
  return SEDES.find((sede) => sede.id === sedeId) || null;
}

export function getSedeName(sedeId) {
  return getSedeById(sedeId)?.name || sedeId;
}

export function getSedeCode(sedeId) {
  return getSedeById(sedeId)?.code || '00';
}
