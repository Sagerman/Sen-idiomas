/**
 * Verificación server-side del Firebase ID Token contra Google Identity Toolkit
 * y validación estricta contra `process.env.ADMIN_UID`.
 *
 * Solo corre en backend (`/api`), nunca se incluye en el bundle del navegador.
 */

export async function verifyAdminRequest(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      error: 'Falta token de autorización Bearer.',
    };
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return {
      ok: false,
      status: 401,
      error: 'Token de autorización vacío.',
    };
  }

  const apiKey = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY;
  const adminUid = (process.env.ADMIN_UID || '').trim();

  if (!apiKey || !adminUid) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración incompleta en el servidor (FIREBASE_API_KEY o ADMIN_UID).',
    };
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    const payload = await response.json().catch(() => ({}));

    if (!response.ok || !Array.isArray(payload.users) || payload.users.length === 0) {
      return {
        ok: false,
        status: 401,
        error: 'Sesión expirada o token de Firebase inválido.',
      };
    }

    const user = payload.users[0];

    if (user.disabled) {
      return {
        ok: false,
        status: 403,
        error: 'Esta cuenta se encuentra deshabilitada.',
      };
    }

    if (user.localId !== adminUid) {
      return {
        ok: false,
        status: 403,
        error: 'Acceso denegado: el usuario autenticado no tiene permisos de fotógrafo administrador.',
      };
    }

    return {
      ok: true,
      uid: user.localId,
      email: user.email || '',
    };
  } catch (error) {
    return {
      ok: false,
      status: 502,
      error: `No se pudo validar el token con Firebase: ${error.message}`,
    };
  }
}

export async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }

  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}
