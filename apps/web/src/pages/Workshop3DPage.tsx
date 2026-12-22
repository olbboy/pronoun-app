import { AppShell } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { audioEngine } from '@/lib/audio-engine';
import {
  Landmark,
  Layers,
  Sparkles,
  Sun,
  Wand2,
  Waves,
} from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { RemountOnContextRestore } from '@/components/three/RemountOnContextRestore';

const ParallaxStoryStage = lazy(() =>
  import('@/components/three/ParallaxStoryStage').then((m) => ({ default: m.ParallaxStoryStage })),
);
const RelightGallery3D = lazy(() =>
  import('@/components/three/RelightGallery3D').then((m) => ({ default: m.RelightGallery3D })),
);
const OceanVoyage3D = lazy(() =>
  import('@/components/three/OceanVoyage3D').then((m) => ({ default: m.OceanVoyage3D })),
);
const PavilionDiorama3D = lazy(() =>
  import('@/components/three/PavilionDiorama3D').then((m) => ({ default: m.PavilionDiorama3D })),
);
const BlenderToysGallery3D = lazy(() =>
  import('@/components/three/BlenderToysGallery3D').then((m) => ({
    default: m.BlenderToysGallery3D,
  })),
);
const BookPageStudio25D = lazy(() =>
  import('@/components/three/BookPageStudio25D').then((m) => ({
    default: m.BookPageStudio25D,
  })),
);

type WorkshopTab = 'parallax' | 'ocean' | 'pavilion' | 'toys' | 'studio';

function StageLoader({ label }: { label: string }) {
  return (
    <div className="flex h-[380px] items-center justify-center rounded-[2rem] border border-border/80 bg-[#122026] font-display text-sm font-bold text-amber-200 shadow-craft-md sm:h-[500px]">
      {label}
    </div>
  );
}

export function Workshop3DPage() {
  const [tab, setTab] = useState<WorkshopTab>('parallax');
  const [visualMode, setVisualMode] = useState<'parallax' | 'relight'>('parallax');

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Clean Storybook 3D World Explorer Header (Zero duplicate dock links!) */}
        <div>
          <Badge variant="honey">Thế Giới 3D Tương Tác</Badge>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl short:mt-1 short:text-xl">
            Khám Phá Ngôi Làng &amp; Đồ Chơi 3D
          </h1>
          <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground short:hidden">
            Chạm vào từng cảnh vật trong làng quê, biển hoàng hôn, đình làng và đồ chơi dân gian để nghe đánh vần.
          </p>
        </div>

        {/* 4-Tab Studio 3D Showcase */}
        <Tabs
          value={tab}
          onValueChange={(v) => {
            audioEngine.playWoodTap(520);
            setTab(v as WorkshopTab);
          }}
          className="space-y-5"
        >
          {/* One row of five at every width: on a phone each scene is an icon over a short name */}
          <TabsList className="grid h-auto w-full grid-cols-5 gap-1 rounded-2xl bg-secondary/75 p-1.5 sm:gap-1.5">
            <TabsTrigger
              value="parallax"
              data-testid="tab-parallax"
              className="min-h-14 flex-col gap-1 rounded-xl px-1 py-1.5 text-[11px] font-extrabold leading-none sm:min-h-11 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
            >
              <Sparkles className="h-5 w-5 shrink-0 sm:h-4 sm:w-4" />
              <span>Làng Quê</span>
            </TabsTrigger>
            <TabsTrigger
              value="ocean"
              data-testid="tab-ocean"
              className="min-h-14 flex-col gap-1 rounded-xl px-1 py-1.5 text-[11px] font-extrabold leading-none sm:min-h-11 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
            >
              <Waves className="h-5 w-5 shrink-0 sm:h-4 sm:w-4" />
              <span className="lg:hidden short:inline!">Biển</span>
              <span className="hidden lg:inline short:hidden!">Biển Hoàng Hôn</span>
            </TabsTrigger>
            <TabsTrigger
              value="pavilion"
              data-testid="tab-pavilion"
              className="min-h-14 flex-col gap-1 rounded-xl px-1 py-1.5 text-[11px] font-extrabold leading-none sm:min-h-11 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
            >
              <Landmark className="h-5 w-5 shrink-0 sm:h-4 sm:w-4" />
              <span>Đình Làng</span>
            </TabsTrigger>
            <TabsTrigger
              value="toys"
              data-testid="tab-toys"
              className="min-h-14 flex-col gap-1 rounded-xl px-1 py-1.5 text-[11px] font-extrabold leading-none sm:min-h-11 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
            >
              <Layers className="h-5 w-5 shrink-0 sm:h-4 sm:w-4" />
              <span>Đồ Chơi</span>
            </TabsTrigger>
            <TabsTrigger
              value="studio"
              data-testid="tab-studio"
              className="min-h-14 flex-col gap-1 rounded-xl px-1 py-1.5 text-[11px] font-extrabold leading-none sm:min-h-11 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
            >
              <Wand2 className="h-5 w-5 shrink-0 sm:h-4 sm:w-4" />
              <span>Tạo Tranh</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="parallax" className="mt-0 space-y-3">
            {tab === 'parallax' && (
              <>
                {/* Clean 1-click sub-mode switch: 3-Plane 2.5D Parallax <-> WebGL2 Relight Shader */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl border border-border/80 bg-card p-1 shadow-craft-xs">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(520);
                        setVisualMode('parallax');
                      }}
                      aria-pressed={visualMode === 'parallax'}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-[10px] px-3 py-1.5 font-display text-xs font-extrabold transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                        visualMode === 'parallax'
                          ? 'bg-primary text-primary-foreground shadow-craft-sm'
                          : 'text-muted-foreground hover:bg-secondary'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Cảnh nhiều lớp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(490);
                        setVisualMode('relight');
                      }}
                      aria-pressed={visualMode === 'relight'}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-[10px] px-3 py-1.5 font-display text-xs font-extrabold transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                        visualMode === 'relight'
                          ? 'bg-primary text-primary-foreground shadow-craft-sm'
                          : 'text-muted-foreground hover:bg-secondary'
                      }`}
                    >
                      <Sun className="h-3.5 w-3.5" />
                      <span>Soi đèn nắng</span>
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {visualMode === 'parallax'
                      ? 'Di chuyển hoặc kéo thanh Nghiêng tranh để ngắm từng lớp cảnh chuyển động sống động'
                      : 'Di chuyển tay để chiếu ánh nắng ấm áp qua từng góc nhỏ trong bức tranh'}
                  </p>
                </div>

                {visualMode === 'parallax' ? (
                  <Suspense fallback={<StageLoader label="Đang mở cảnh làng quê nhiều lớp..." />}>
                    <ParallaxStoryStage />
                  </Suspense>
                ) : (
                  <Suspense fallback={<StageLoader label="Đang bật ánh sáng cho phòng tranh..." />}>
                    <RelightGallery3D />
                  </Suspense>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="ocean" className="mt-0">
            {tab === 'ocean' && (
              <Suspense fallback={<StageLoader label="Đang mở Biển Hoàng Hôn & Thuyền Buồm..." />}>
                <RemountOnContextRestore>
                  <OceanVoyage3D />
                </RemountOnContextRestore>
              </Suspense>
            )}
          </TabsContent>

          <TabsContent value="pavilion" className="mt-0">
            {tab === 'pavilion' && (
              <Suspense fallback={<StageLoader label="Đang mở mô hình Đình Làng Cổ..." />}>
                <RemountOnContextRestore>
                  <PavilionDiorama3D />
                </RemountOnContextRestore>
              </Suspense>
            )}
          </TabsContent>

          <TabsContent value="toys" className="mt-0">
            {tab === 'toys' && (
              <Suspense fallback={<StageLoader label="Đang mở góc 6 món đồ chơi dân gian..." />}>
                <RemountOnContextRestore>
                  <BlenderToysGallery3D />
                </RemountOnContextRestore>
              </Suspense>
            )}
          </TabsContent>

          <TabsContent value="studio" className="mt-0">
            {tab === 'studio' && (
              <Suspense fallback={<StageLoader label="Đang mở góc Tự Tạo Tranh Nổi..." />}>
                <BookPageStudio25D />
              </Suspense>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
