import { AppShell } from '@/components/layout/AppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { audioEngine } from '@/lib/audio-engine';
import {
  ArrowRight,
  Box,
  Compass,
  Landmark,
  Layers,
  Music,
  Sparkles,
  Sun,
  Wand2,
  Waves,
} from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';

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
      <div className="space-y-6">
        {/* Header — Clean Storybook 3D World Explorer */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="honey">Thế Giới 3D Tương Tác</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Khám Phá Ngôi Làng &amp; Đồ Chơi 3D
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Dạo chơi qua làng quê mùa xuân, thuyền buồm trên biển hoàng hôn, đình làng cổ, bộ sưu tập 6 đồ chơi dân gian xoay mọi góc và góc tự tạo tranh nổi từ ảnh của bé.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline" className="min-h-11 rounded-2xl">
              <Link to="/ghep-van">
                <Box className="h-4 w-4 text-ocean" />
                <span>Bàn ghép gỗ</span>
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="min-h-11 rounded-2xl">
              <Link to="/thanh-dieu">
                <Music className="h-4 w-4 text-coral" />
                <span>Đồi 6 dấu thanh</span>
              </Link>
            </Button>
          </div>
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
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1.5 rounded-2xl bg-secondary/75 p-1.5 sm:grid-cols-5">
            <TabsTrigger
              value="parallax"
              data-testid="tab-parallax"
              className="min-h-11 gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold sm:text-sm"
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Làng Quê</span>
            </TabsTrigger>
            <TabsTrigger
              value="ocean"
              data-testid="tab-ocean"
              className="min-h-11 gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold sm:text-sm"
            >
              <Waves className="h-4 w-4 shrink-0" />
              <span>Biển Hoàng Hôn</span>
            </TabsTrigger>
            <TabsTrigger
              value="pavilion"
              data-testid="tab-pavilion"
              className="min-h-11 gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold sm:text-sm"
            >
              <Landmark className="h-4 w-4 shrink-0" />
              <span>Đình Làng</span>
            </TabsTrigger>
            <TabsTrigger
              value="toys"
              data-testid="tab-toys"
              className="min-h-11 gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold sm:text-sm"
            >
              <Layers className="h-4 w-4 shrink-0" />
              <span>Đồ Chơi</span>
            </TabsTrigger>
            <TabsTrigger
              value="studio"
              data-testid="tab-studio"
              className="col-span-2 min-h-11 gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold sm:col-span-1 sm:text-sm"
            >
              <Wand2 className="h-4 w-4 shrink-0" />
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
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                        visualMode === 'parallax'
                          ? 'bg-primary text-primary-foreground shadow-sm'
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
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                        visualMode === 'relight'
                          ? 'bg-primary text-primary-foreground shadow-sm'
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
                <OceanVoyage3D />
              </Suspense>
            )}
          </TabsContent>

          <TabsContent value="pavilion" className="mt-0">
            {tab === 'pavilion' && (
              <Suspense fallback={<StageLoader label="Đang mở mô hình Đình Làng Cổ..." />}>
                <PavilionDiorama3D />
              </Suspense>
            )}
          </TabsContent>

          <TabsContent value="toys" className="mt-0">
            {tab === 'toys' && (
              <Suspense fallback={<StageLoader label="Đang mở góc 6 món đồ chơi dân gian..." />}>
                <BlenderToysGallery3D />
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

        {/* Cross-Links to Dedicated Learning Labs */}
        <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/tap-doc"
            className="group flex items-center justify-between gap-3 rounded-3xl border border-coral/35 bg-coral-soft/40 p-4 shadow-craft-sm transition hover:border-coral hover:shadow-craft-md"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-coral">Góc Tập Đọc</p>
              <p className="mt-0.5 font-display text-base font-extrabold text-foreground">
                Thơ vui, truyện ngắn &amp; câu đố
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-coral transition group-hover:translate-x-1" />
          </Link>

          <Link
            to="/ghep-van"
            className="group flex items-center justify-between gap-3 rounded-3xl border border-border/80 bg-card p-4 shadow-craft-sm transition hover:border-ocean/60 hover:shadow-craft-md"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ocean">Bàn Ghép Vần</p>
              <p className="mt-0.5 font-display text-base font-extrabold text-foreground">
                Chạm khối gỗ ghép chữ vui
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-ocean" />
          </Link>

          <Link
            to="/thanh-dieu"
            className="group flex items-center justify-between gap-3 rounded-3xl border border-border/80 bg-card p-4 shadow-craft-sm transition hover:border-coral/60 hover:shadow-craft-md"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-coral">Đồi 6 Dấu Thanh</p>
              <p className="mt-0.5 font-display text-base font-extrabold text-foreground">
                Bi Nắng lăn theo 6 đường dấu
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-coral" />
          </Link>

          <Link
            to="/hoc"
            className="group flex items-center justify-between gap-3 rounded-3xl border border-border/80 bg-card p-4 shadow-craft-sm transition hover:border-jade/60 hover:shadow-craft-md"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-jade">Ngôi Làng Học Vần</p>
              <p className="mt-0.5 font-display text-base font-extrabold text-foreground">
                Lộ trình 6 chặng &amp; 125 bài
              </p>
            </div>
            <Compass className="h-5 w-5 shrink-0 text-muted-foreground transition group-hover:rotate-12 group-hover:text-jade" />
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
