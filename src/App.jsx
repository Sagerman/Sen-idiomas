import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import GalleryPage from './pages/GalleryPage';

const AdminPage = lazy(() => import('./pages/AdminPage'));

function AdminRouteFallback() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#F4F4F4] text-[#111111]">
      <p className="rounded-none border border-[#E5E5E5] bg-white px-6 py-4 text-[0.875rem] font-semibold">
        Cargando panel del fotógrafo...
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<GalleryPage />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<AdminRouteFallback />}>
              <AdminPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
