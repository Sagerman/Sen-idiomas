import { useEffect, useMemo, useState } from 'react';
import { Loader2, LogOut } from 'lucide-react';
import { SEDES } from '../config/institute';
import { signOutPhotographer, subscribeAuthState } from '../services/authService';
import { getGalleryStats, subscribePhotos } from '../services/photoService';
import { formatBytes, formatShortDate } from '../utils/formatters';
import AdminGalleryManager from '../components/AdminGalleryManager';
import AdminLogin from '../components/AdminLogin';
import BatchUploadPanel from '../components/BatchUploadPanel';
import Eyebrow from '../components/Eyebrow';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [photosLoading, setPhotosLoading] = useState(true);
  const [firestoreError, setFirestoreError] = useState('');

  useEffect(() => {
    return subscribeAuthState((currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!user) {
      setPhotos([]);
      setPhotosLoading(false);
      setFirestoreError('');
      return undefined;
    }

    setPhotosLoading(true);
    setFirestoreError('');

    return subscribePhotos(
      (items) => {
        setPhotos(items);
        setPhotosLoading(false);
        setFirestoreError('');
      },
      (error) => {
        setPhotosLoading(false);
        const code = error?.code ? `(${error.code}) ` : '';
        const detail = error?.message || 'Error al consultar la colección `fotos`.';
        setFirestoreError(`Error leyendo Cloud Firestore (colección \`fotos\`): ${code}${detail}`);
      }
    );
  }, [user]);

  const stats = useMemo(() => getGalleryStats(photos), [photos]);

  const handleSignOut = async () => {
    await signOutPhotographer();
    setUser(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-dvh flex flex-col bg-[#F4F4F4] text-[#111111]">
        <Navbar showAnnouncement={false} />
        <main className="flex flex-1 items-center justify-center px-4 py-16">
          <div className="inline-flex items-center gap-3 rounded-none border border-[#E5E5E5] bg-white px-6 py-4 text-[0.875rem] font-semibold text-[#111111]">
            <Loader2 className="h-4 w-4 animate-spin text-[#D23228]" aria-hidden="true" />
            <span>Verificando sesión de fotógrafo...</span>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-dvh flex flex-col bg-[#F4F4F4] text-[#111111]">
        <Navbar showAnnouncement={false} />
        <AdminLogin onAuthenticated={setUser} />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#F4F4F4] text-[#111111]">
      <Navbar showAnnouncement={false} />

      <main className="flex-1">
        {/* Encabezado del Panel */}
        <section className="border-b border-[#E5E5E5] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="space-y-3">
                <Eyebrow>Panel del Fotógrafo</Eyebrow>
                <h1 className="editorial-section-title font-extrabold text-[#111111]">
                  Gestión de{' '}
                  <span className="editorial-serif-accent text-[#D23228]">Clausura.</span>
                </h1>
                <p className="text-[0.9375rem] text-[#525252]">
                  Sesión activa como{' '}
                  <span className="font-semibold text-[#111111]">{user.email}</span> · Conectado
                  a Cloud Firestore y Cloudflare R2 con conservación de originales sin pérdida.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-none border border-[#0E0E0E] bg-white px-5 py-2.5 text-[0.8125rem] font-semibold text-[#111111] transition-colors hover:bg-[#0E0E0E] hover:text-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>

            {firestoreError && (
              <div
                role="alert"
                className="mt-6 rounded-none border-l-4 border-[#D23228] bg-[#D23228]/8 px-4 py-3 text-[0.875rem] font-medium text-[#111111]"
              >
                {firestoreError}
              </div>
            )}

            {/* Tarjetas de resumen numeradas 01, 02, 03 estilo SEN Idiomas */}
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* 01 — Tarjeta Roja (#D23228) */}
              <div className="rounded-none bg-[#D23228] p-6 text-white flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between">
                  <span className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-white/80">
                    Total de Fotos
                  </span>
                  <span className="text-[0.8125rem] font-extrabold tabular-nums text-white/75">
                    01
                  </span>
                </div>
                <div>
                  <p className="text-[2.5rem] font-extrabold tracking-tight leading-none tabular-nums">
                    {stats.totalPhotos}
                  </p>
                  <p className="mt-2 text-[0.8125rem] text-white/85">
                    Fotografías activas en la galería pública de clausura
                  </p>
                </div>
              </div>

              {/* 02 — Tarjeta Negra (#0E0E0E) */}
              <div className="rounded-none bg-[#0E0E0E] p-6 text-white flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between">
                  <span className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#A3A3A3]">
                    Sedes con Fotos
                  </span>
                  <span className="text-[0.8125rem] font-extrabold tabular-nums text-[#D23228]">
                    02
                  </span>
                </div>
                <div>
                  <p className="text-[2.5rem] font-extrabold tracking-tight leading-none tabular-nums">
                    {stats.sedesWithPhotos}
                    <span className="text-[1.25rem] font-semibold text-[#A3A3A3]">
                      {' '}
                      / {SEDES.length}
                    </span>
                  </p>
                  <p className="mt-2 text-[0.8125rem] text-[#A3A3A3]">
                    Cobertura regional publicada entre las sedes configuradas
                  </p>
                </div>
              </div>

              {/* 03 — Tarjeta Gris Superficie (#F4F4F4) */}
              <div className="rounded-none border border-[#E5E5E5] bg-[#F4F4F4] p-6 text-[#111111] flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between">
                  <span className="text-[0.72rem] font-bold uppercase tracking-[0.2em] text-[#525252]">
                    Peso Ahorrado · WebP
                  </span>
                  <span className="text-[0.8125rem] font-extrabold tabular-nums text-[#D23228]">
                    03
                  </span>
                </div>
                <div>
                  <p className="text-[2.25rem] font-extrabold tracking-tight leading-none tabular-nums">
                    {formatBytes(stats.savedBytes)}
                    <span className="ml-2 text-[0.95rem] font-bold text-[#D23228]">
                      (-{stats.savedPercentage}%)
                    </span>
                  </p>
                  <p className="mt-2 text-[0.8125rem] text-[#525252]">
                    Último lote: {formatShortDate(stats.lastBatchUploadedAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Módulos principales del Panel */}
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
          <BatchUploadPanel existingPhotos={photos} />
          <AdminGalleryManager photos={photos} isLoading={photosLoading} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
