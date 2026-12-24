import { markAppReady, platform } from '@/lib/platform';
import { AppStoreProvider, useAppStore } from '@/lib/store';
import { LandingPage } from '@/pages/LandingPage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect } from 'react';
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
const PoemFieldPage = lazy(() =>
  import('@/pages/PoemFieldPage').then((m) => ({ default: m.PoemFieldPage }))
);
const PoemPage = lazy(() => import('@/pages/PoemPage').then((m) => ({ default: m.PoemPage })));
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

/**
 * `/` is the public landing page in a browser tab. Inside the iOS app or an installed PWA a child
 * goes straight to onboarding (first run) or the learning village.
 */
function EntryRoute() {
  const { state } = useAppStore();
  const target = platform.entryRoute(Boolean(state.profile));
  return target ? <Navigate to={target} replace /> : <LandingPage />;
}

/** Sits inside the Suspense boundary, so its effect runs only once a real screen has committed. */
function ReadySignal() {
  useEffect(() => {
    markAppReady();
  }, []);
  return null;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppStoreProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<EntryRoute />} />
              <Route path="/bat-dau" element={<OnboardingPage />} />
              <Route path="/hoc" element={<LearningMapPage />} />
              <Route path="/bai-hoc/:lessonId" element={<LessonPage />} />
              <Route path="/ghep-van" element={<BlendingLabPage />} />
              <Route path="/thanh-dieu" element={<TonePlaygroundPage />} />
              <Route path="/kho-chu" element={<LetterGardenPage />} />
              <Route path="/tap-doc" element={<ReadingCornerPage />} />
              <Route path="/dong-tho" element={<PoemFieldPage />} />
              <Route path="/dong-tho/:poemId" element={<PoemPage />} />
              <Route path="/dao-duc" element={<Navigate to="/tap-doc?tab=ethics" replace />} />
              <Route path="/truyen-ke" element={<Navigate to="/tap-doc?tab=stories" replace />} />
              <Route path="/xuong-3d" element={<Workshop3DPage />} />
              <Route path="/phu-huynh" element={<ParentCornerPage />} />
              {/* Internal audio QA studio: never shipped inside the App Store build */}
              {platform.isNative ? null : (
                <Route path="/kiem-dinh-am-thanh" element={<AudioAuditStudioPage />} />
              )}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ReadySignal />
          </Suspense>
        </BrowserRouter>
        <Toaster position="top-center" richColors />
      </AppStoreProvider>
    </QueryClientProvider>
  );
}
