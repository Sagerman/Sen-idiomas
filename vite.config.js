import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Plugin únicamente de desarrollo (`vite dev`): ejecuta las mismas funciones
 * serverless de `/api/*.js` que corre Vercel en producción, cargando `.env`
 * exclusivamente en el proceso Node del servidor (nunca expuesto al bundle).
 */
function localVercelApiPlugin() {
  const routes = {
    '/api/r2-presign': () => import('./api/r2-presign.js'),
    '/api/r2-delete': () => import('./api/r2-delete.js'),
    '/api/download': () => import('./api/download.js'),
  };

  return {
    name: 'sen-local-vercel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const parsedUrl = new URL(req.url || '/', 'http://localhost');
        const loader = routes[parsedUrl.pathname];
        if (!loader) return next();

        // Adaptador mínimo compatible con la firma `(req, res)` de Vercel Functions
        req.query = Object.fromEntries(parsedUrl.searchParams.entries());

        res.status = (code) => {
          res.statusCode = code;
          return res;
        };

        res.json = (data) => {
          if (!res.getHeader('Content-Type')) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
          }
          res.end(JSON.stringify(data));
          return res;
        };

        try {
          const mod = await loader();
          await mod.default(req, res);
        } catch (error) {
          console.error(`[local-api] Error en ${parsedUrl.pathname}:`, error);
          if (!res.writableEnded) {
            res.status(500).json({
              error: error?.message || 'Error interno ejecutando el endpoint /api local.',
            });
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Carga variables de `.env` (incluyendo las privadas de backend sin prefijo VITE_)
  // únicamente en `process.env` del proceso Node de desarrollo.
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }

  return {
    plugins: [react(), tailwindcss(), localVercelApiPlugin()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-router-dom', 'react-dom'],
            'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          },
        },
      },
    },
  };
});
