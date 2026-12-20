import { AppStoreProvider } from '@/lib/store';
import { LandingPage } from '@/pages/LandingPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';

const OnboardingPage = lazy(() =>
  import('@/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const LearningMapPage = lazy(() =>
  import('@/pages/LearningMapPage').then((m) => ({ default: m.LearningMapPage }))
);
const LessonPage = lazy(() =>
  import('@/pages/LessonPage').then((m) => ({ default: m.LessonPage }))
);
const BlendingLabPage = lazy(() =>
  import('@/pages/BlendingLabPage').then((m) => ({ default: m.BlendingLabPage }))
);
const TonePlaygroundPage = lazy(() =>
  import('@/pages/TonePlaygroundPage').then((m) => ({ default: m.TonePlaygroundPage }))
);
const LetterGardenPage = lazy(() =>
  import('@/pages/LetterGardenPage').then((m) => ({ default: m.LetterGardenPage }))
);
const ReadingCornerPage = lazy(() =>
  import('@/pages/ReadingCornerPage').then((m) => ({ default: m.ReadingCornerPage }))
);
const ParentCornerPage = lazy(() =>
  import('@/pages/ParentCornerPage').then((m) => ({ default: m.ParentCornerPage }))
);
const AudioAuditStudioPage = lazy(() =>
  import('@/pages/AudioAuditStudioPage').then((m) => ({ default: m.AudioAuditStudioPage }))
);
const Workshop3DPage = lazy(() =>
  import('@/pages/Workshop3DPage').then((m) => ({ default: m.Workshop3DPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <img
          src="/illustrations/mascot-ga-nang.webp"
          alt="Bé Gà Nắng đang chuẩn bị"
          className="h-16 w-16 rounded-2xl object-cover shadow-craft-sm"
        />
        <p className="font-display text-base font-bold text-muted-foreground">Đang mở góc học...</p>
      </div>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppStoreProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/bat-dau" element={<OnboardingPage />} />
              <Route path="/hoc" element={<LearningMapPage />} />
              <Route path="/bai-hoc/:lessonId" element={<LessonPage />} />
              <Route path="/ghep-van" element={<BlendingLabPage />} />
              <Route path="/thanh-dieu" element={<TonePlaygroundPage />} />
              <Route path="/kho-chu" element={<LetterGardenPage />} />
              <Route path="/tap-doc" element={<ReadingCornerPage />} />
              <Route path="/dao-duc" element={<Navigate to="/tap-doc?tab=ethics" replace />} />
              <Route path="/truyen-ke" element={<Navigate to="/tap-doc?tab=stories" replace />} />
              <Route path="/xuong-3d" element={<Workshop3DPage />} />
              <Route path="/phu-huynh" element={<ParentCornerPage />} />
              <Route path="/kiem-dinh-am-thanh" element={<AudioAuditStudioPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster position="top-center" richColors />
      </AppStoreProvider>
    </QueryClientProvider>
  );
}
