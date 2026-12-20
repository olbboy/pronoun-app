import { AppShell } from '@/components/layout/AppShell';
import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getExploreLandmarks, WORLD_ACCENT_STYLES } from '@/components/world/worldDestinations';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import {
  getCurriculumStages,
  getRecommendedStartStage,
  searchSgkLessons,
  SGK_125_LESSONS,
  SGK_SECTIONS,
  type CurriculumTrack,
  type LearningStage,
} from '@vanvui/phonics-engine';
import {
  BookOpen,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  Grid2x2,
  Mountain,
  Play,
  Search,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

const TopographyMap3D = lazy(() =>
  import('@/components/three/TopographyMap3D').then((m) => ({ default: m.TopographyMap3D }))
);

const STAGE_STYLES: Record<
  LearningStage['accentToken'],
  {
    banner: string;
    node: string;
    badge: 'default' | 'ocean' | 'honey' | 'bamboo' | 'plum' | 'jade';
    biomeCard: string;
    pathStroke: string;
  }
> = {
  coral: {
    banner: 'bg-coral text-primary-foreground',
    node: 'tile-coral-solid',
    badge: 'default',
    biomeCard: 'border-coral/25 bg-gradient-to-b from-coral-soft/50 via-card/90 to-card',
    pathStroke: 'text-coral/35',
  },
  honey: {
    banner: 'bg-honey text-foreground',
    node: 'tile-honey-solid',
    badge: 'honey',
    biomeCard: 'border-honey/35 bg-gradient-to-b from-honey-soft/55 via-card/90 to-card',
    pathStroke: 'text-honey/45',
  },
  ocean: {
    banner: 'bg-ocean text-primary-foreground',
    node: 'tile-ocean-solid',
    badge: 'ocean',
    biomeCard: 'border-ocean/25 bg-gradient-to-b from-ocean-soft/50 via-card/90 to-card',
    pathStroke: 'text-ocean/35',
  },
  bamboo: {
    banner: 'bg-bamboo text-primary-foreground',
    node: 'tile-bamboo-solid',
    badge: 'bamboo',
    biomeCard: 'border-bamboo/25 bg-gradient-to-b from-bamboo-soft/50 via-card/90 to-card',
    pathStroke: 'text-bamboo/35',
  },
  plum: {
    banner: 'bg-plum text-primary-foreground',
    node: 'tile-plum-solid',
    badge: 'plum',
    biomeCard: 'border-plum/25 bg-gradient-to-b from-plum-soft/50 via-card/90 to-card',
    pathStroke: 'text-plum/35',
  },
  jade: {
    banner: 'bg-jade text-primary-foreground',
    node: 'tile-jade-solid',
    badge: 'jade',
    biomeCard: 'border-jade/25 bg-gradient-to-b from-jade-soft/50 via-card/90 to-card',
    pathStroke: 'text-jade/35',
  },
};

const WINDING_OFFSETS = [
  'translate-x-0',
  'translate-x-6 sm:translate-x-12',
  '-translate-x-6 sm:-translate-x-12',
  'translate-x-3 sm:translate-x-7',
];

const VILLAGE_LANDMARKS = getExploreLandmarks();

type VolumeFilter = 'all' | '1' | '2';

export function LearningMapPage() {
  const { state, setCurriculumTrack } = useAppStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const stages = getCurriculumStages();

  const [guideStage, setGuideStage] = useState<LearningStage | null>(null);
  const [volumeFilter, setVolumeFilter] = useState<VolumeFilter>('all');
  const [sgkQuery, setSgkQuery] = useState('');
  const [openSectionId, setOpenSectionId] = useState<string>('sec-1');
  const [showTopo3D, setShowTopo3D] = useState(false);

  const trackParam = searchParams.get('track');
  useEffect(() => {
    if (trackParam === 'sgk_full' || trackParam === 'preschool') {
      if (state.curriculumTrack !== trackParam) {
        setCurriculumTrack(trackParam);
      }
    }
  }, [trackParam, state.curriculumTrack, setCurriculumTrack]);

  const activeTrack: CurriculumTrack = state.curriculumTrack;
  const recommendedStage = getRecommendedStartStage(state.profile?.ageYears ?? 4);
  const buddy = getBuddyMeta(state.profile?.avatarId);

  const allPreschoolLessons = useMemo(() => stages.flatMap((s) => s.lessons), [stages]);
  const nextPreschoolLesson =
    allPreschoolLessons.find((l) => !state.completedLessons[l.id] && l.stageId >= recommendedStage) ??
    allPreschoolLessons.find((l) => !state.completedLessons[l.id]) ??
    allPreschoolLessons[0]!;

  const nextSgkLesson =
    SGK_125_LESSONS.find((l) => !state.completedLessons[l.id]) ?? SGK_125_LESSONS[0]!;
  const sgkCompletedTotal = useMemo(
    () => SGK_125_LESSONS.filter((l) => (state.completedLessons[l.id] ?? 0) > 0).length,
    [state.completedLessons]
  );

  const visibleStages = useMemo(() => {
    if (volumeFilter === 'all') return stages;
    const vol = volumeFilter === '1' ? 1 : 2;
    return stages.filter((s) => s.volume === vol);
  }, [stages, volumeFilter]);

  const vol1Stats = useMemo(() => {
    const ls = stages.filter((s) => s.volume === 1).flatMap((s) => s.lessons);
    const done = ls.filter((l) => (state.completedLessons[l.id] ?? 0) > 0).length;
    return { done, total: ls.length };
  }, [stages, state.completedLessons]);

  const vol2Stats = useMemo(() => {
    const ls = stages.filter((s) => s.volume === 2).flatMap((s) => s.lessons);
    const done = ls.filter((l) => (state.completedLessons[l.id] ?? 0) > 0).length;
    return { done, total: ls.length };
  }, [stages, state.completedLessons]);

  const filteredSgkLessons = useMemo(() => {
    const base = searchSgkLessons(sgkQuery);
    if (volumeFilter === 'all') return base;
    const vol = volumeFilter === '1' ? 1 : 2;
    return base.filter((l) => l.volume === vol);
  }, [sgkQuery, volumeFilter]);

  const visibleSgkSections = useMemo(() => {
    if (volumeFilter === 'all') return SGK_SECTIONS;
    const vol = volumeFilter === '1' ? 1 : 2;
    return SGK_SECTIONS.filter((s) => s.volume === vol);
  }, [volumeFilter]);

  function handleSwitchTrack(next: CurriculumTrack) {
    audioEngine.playWoodTap(next === 'sgk_full' ? 540 : 460);
    setCurriculumTrack(next);
    if (searchParams.has('track')) {
      searchParams.set('track', next);
      setSearchParams(searchParams, { replace: true });
    }
  }

  const heroNextHref =
    activeTrack === 'sgk_full'
      ? `/bai-hoc/${nextSgkLesson.id}`
      : `/bai-hoc/${nextPreschoolLesson.id}`;
  const heroNextTitle =
    activeTrack === 'sgk_full' ? nextSgkLesson.title : nextPreschoolLesson.title;
  const heroNextSubtitle =
    activeTrack === 'sgk_full' ? nextSgkLesson.subtitle : nextPreschoolLesson.subtitle;

  return (
    <AppShell>
      {/* 1. Illustrated Village World Welcome Banner (Full-Bleed Storybook Frame) */}
      <section className="relative overflow-hidden rounded-[32px] border border-border/75 bg-card shadow-craft-lg">
        <img
          src="/illustrations/hero-village.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-28 sm:opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-card/96 via-card/88 to-card/70"
        />

        <div className="relative flex flex-col justify-between gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <img
                src={buddy.image}
                alt={buddy.name}
                className="h-18 w-18 rounded-3xl object-cover ring-4 ring-white shadow-craft-md sm:h-20 sm:w-20"
              />
              <button
                type="button"
                onClick={() => void audioEngine.playPraise('welcome')}
                aria-label="Nghe bạn đồng hành chào bé"
                className="tile-tactile tile-honey-solid absolute -bottom-2 -right-2 inline-flex h-10 w-10 items-center justify-center rounded-full ring-2 ring-white cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>

            <div className="min-w-0">
              <Badge variant={activeTrack === 'sgk_full' ? 'jade' : 'honey'}>
                {activeTrack === 'sgk_full'
                  ? `Chuẩn bị Lớp 1 · ${sgkCompletedTotal}/125 bài`
                  : 'Ngôi Làng Vần Vui · 6 Chặng'}
              </Badge>
              <h1 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                {state.profile
                  ? `Chào bé ${state.profile.displayName}! Hôm nay chơi gì nào?`
                  : 'Chào mừng đến Ngôi Làng Vần Vui!'}
              </h1>
              <p className="mt-1 text-sm font-semibold text-muted-foreground">
                Bài tiếp theo: <strong className="text-foreground">{heroNextTitle}</strong> ·{' '}
                {heroNextSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button asChild size="lg" variant="bamboo" className="min-h-14 flex-1 rounded-2xl sm:flex-initial">
              <Link to={heroNextHref}>
                <Play className="h-5 w-5 fill-current" />
                <span>Chơi bài tiếp theo</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 2. Illustrated "Đi Chơi Khắp Làng" Landmark Strip (Picture-First for Ages 3–6!) */}
      <section aria-label="Các khu vui chơi trong Ngôi Làng" className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-foreground sm:text-xl">
            Đi chơi khắp Ngôi Làng
          </h2>
          <span className="shrink-0 whitespace-nowrap text-xs font-bold text-muted-foreground">
            Chạm hình để chơi
          </span>
        </div>

        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0 sm:pb-0">
          {VILLAGE_LANDMARKS.map((dest) => {
            const Icon = dest.icon;
            const styles = WORLD_ACCENT_STYLES[dest.accent];
            return (
              <Link
                key={dest.id}
                to={dest.to}
                onClick={() => audioEngine.playWoodTap(500)}
                className={cn(
                  'group flex w-[148px] shrink-0 snap-start flex-col overflow-hidden rounded-[24px] border bg-card p-1.5 shadow-craft-sm transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-craft-md active:scale-[0.97] sm:w-auto',
                  styles.cardBorder
                )}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-muted">
                  <img
                    src={dest.artwork}
                    alt={dest.label}
                    loading="eager"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    className={cn(
                      'absolute left-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-xl shadow-craft-sm',
                      styles.badgeBg
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="px-1.5 pb-1.5 pt-2">
                  <p className="truncate font-display text-sm font-extrabold text-foreground">
                    {dest.label}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-muted-foreground">
                    {dest.kidSubtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Age-Consistent Learning Track Switcher (3–5yo vs 5–6yo) */}
      <section aria-label="Chọn nhịp học phù hợp độ tuổi" className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleSwitchTrack('preschool')}
          className={cn(
            'tile-tactile flex min-h-16 items-center justify-between gap-3 rounded-3xl border p-4 text-left cursor-pointer',
            activeTrack === 'preschool'
              ? 'border-coral/50 bg-coral-soft/70 shadow-craft-sm ring-2 ring-coral/30'
              : 'border-border bg-card hover:bg-muted/60'
          )}
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-coral-ink">
              <Sparkles className="h-3.5 w-3.5" /> Bé 3–5 tuổi · Làm quen
            </span>
            <p className="mt-0.5 font-display text-base font-extrabold text-foreground sm:text-lg">
              6 Chặng vui (23 bài)
            </p>
            <p className="text-xs font-semibold text-muted-foreground">
              Nhẹ nhàng, ghép tiếng nhanh, không bị ngợp.
            </p>
          </div>
          {activeTrack === 'preschool' ? (
            <Badge variant="default" className="shrink-0">
              Đang chọn
            </Badge>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTrack('sgk_full')}
          className={cn(
            'tile-tactile flex min-h-16 items-center justify-between gap-3 rounded-3xl border p-4 text-left cursor-pointer',
            activeTrack === 'sgk_full'
              ? 'border-jade/55 bg-jade-soft/70 shadow-craft-sm ring-2 ring-jade/30'
              : 'border-border bg-card hover:bg-muted/60'
          )}
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-jade-ink">
              <BookOpenText className="h-3.5 w-3.5 shrink-0" /> Bé 5–6 tuổi · Chuẩn bị Lớp 1
            </span>
            <p className="mt-0.5 font-display text-base font-extrabold text-foreground sm:text-lg">
              Đầy đủ (125 bài)
            </p>
            <p className="text-xs font-semibold text-muted-foreground">
              Trọn 29 chữ, 153 vần, tập đọc thơ &amp; câu đố.
            </p>
          </div>
          {activeTrack === 'sgk_full' ? (
            <Badge variant="jade" className="shrink-0">
              Đang chọn
            </Badge>
          ) : null}
        </button>
      </section>

      {/* Filter Bar + Optional 3D Mountain Map Toggle */}
      <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs value={volumeFilter} onValueChange={(v) => setVolumeFilter(v as VolumeFilter)}>
          <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
            <TabsTrigger value="all" className="px-2 text-xs sm:px-4 sm:text-sm">
              {activeTrack === 'sgk_full' ? 'Tất cả (125)' : 'Tất cả (6 chặng)'}
            </TabsTrigger>
            <TabsTrigger value="1" className="px-2 text-xs tabular-nums sm:px-4 sm:text-sm">
              {activeTrack === 'sgk_full'
                ? 'Cơ bản (1–80)'
                : `Cơ bản (${vol1Stats.done}/${vol1Stats.total})`}
            </TabsTrigger>
            <TabsTrigger value="2" className="px-2 text-xs tabular-nums sm:px-4 sm:text-sm">
              {activeTrack === 'sgk_full'
                ? 'Nâng cao (81–125)'
                : `Nâng cao (${vol2Stats.done}/${vol2Stats.total})`}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button
          type="button"
          size="default"
          variant={showTopo3D ? 'honey' : 'outline'}
          className="min-h-11 shrink-0 rounded-2xl"
          onClick={() => {
            audioEngine.playWoodTap(520);
            setShowTopo3D((v) => !v);
          }}
          aria-expanded={showTopo3D}
        >
          <Mountain className="h-4 w-4" />
          <span>{showTopo3D ? 'Ẩn bản đồ núi 3D' : 'Xem bản đồ núi 3D'}</span>
        </Button>
      </div>

      {showTopo3D ? (
        <section className="mt-5" aria-label="Bản đồ 6 ngọn núi đánh vần">
          <Suspense
            fallback={
              <div className="flex h-[320px] items-center justify-center rounded-[2rem] border border-slate-700 bg-[#0d1924] font-display text-sm font-bold text-teal-100">
                Đang mở Bản Đồ 6 Ngọn Núi...
              </div>
            }
          >
            <TopographyMap3D compact />
          </Suspense>
        </section>
      ) : null}

      {/* ================= TRACK A: STORYBOOK BIOME WINDING PATH (23 LESSONS) ================= */}
      {activeTrack === 'preschool' ? (
        <div className="mt-7 space-y-8">
          {visibleStages.map((stage) => {
            const style = STAGE_STYLES[stage.accentToken];
            const stageCompletedCount = stage.lessons.filter(
              (l) => (state.completedLessons[l.id] ?? 0) > 0
            ).length;

            return (
              <section
                key={stage.id}
                aria-labelledby={`stage-heading-${stage.id}`}
                className={cn(
                  'overflow-hidden rounded-[32px] border p-4 shadow-craft-md sm:p-6',
                  style.biomeCard
                )}
              >
                {/* Clean Non-Sticky Stage Signpost (Zero collision with Floating Top HUD!) */}
                <div
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-3xl px-4 py-3.5 shadow-craft-sm sm:px-5 sm:py-4',
                    style.banner
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="font-display text-[11px] font-extrabold uppercase tracking-wider opacity-95 sm:text-xs">
                        {stage.ageHint}
                      </span>
                      <span className="rounded-full bg-black/15 px-2.5 py-0.5 font-display text-[11px] font-bold tabular-nums sm:text-xs">
                        {stageCompletedCount}/{stage.lessons.length} bài
                      </span>
                    </div>
                    <h2
                      id={`stage-heading-${stage.id}`}
                      className="mt-0.5 font-display text-base font-extrabold sm:text-xl"
                    >
                      {stage.title}
                    </h2>
                    <p className="hidden text-xs font-semibold opacity-90 sm:block sm:text-sm">
                      {stage.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGuideStage(stage)}
                    aria-label={`Mẹo cho ba mẹ ${stage.title}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl bg-black/15 px-3 py-2 font-display text-xs font-bold transition-colors hover:bg-black/25 cursor-pointer sm:min-h-12 sm:px-3.5 sm:text-sm"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span className="hidden sm:inline">Mẹo ba mẹ</span>
                  </button>
                </div>

                {/* Storybook Stepping-Stone Winding Trail (Duolingo ABC-inspired with Buddy marker!) */}
                <div className="relative mx-auto mt-6 flex max-w-lg flex-col items-center gap-7 py-2">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 120 400"
                    preserveAspectRatio="none"
                    className={cn(
                      'pointer-events-none absolute inset-y-8 left-1/2 z-0 h-[calc(100%-4rem)] w-32 -translate-x-1/2',
                      style.pathStroke
                    )}
                  >
                    <path
                      d="M 60 0 C 110 90, 10 180, 60 270 C 100 330, 40 360, 60 400"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeDasharray="10 12"
                      strokeLinecap="round"
                    />
                  </svg>

                  {stage.lessons.map((lesson, idx) => {
                    const stars = state.completedLessons[lesson.id] ?? 0;
                    const isCurrent = lesson.id === nextPreschoolLesson.id;
                    const offset = WINDING_OFFSETS[idx % WINDING_OFFSETS.length];
                    const isReview = lesson.kind === 'review';
                    const isReading = lesson.kind === 'reading';

                    return (
                      <div
                        key={lesson.id}
                        className={cn('relative z-[1] flex flex-col items-center', offset)}
                      >
                        {isCurrent ? (
                          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-foreground px-3.5 py-1 font-display text-xs font-extrabold tracking-wide text-background shadow-craft-sm">
                            <Sparkles className="h-3.5 w-3.5 text-honey" />
                            <span>CHƠI NGAY</span>
                          </div>
                        ) : isReview ? (
                          <Badge variant="ocean" className="mb-1.5">
                            Bảng Ghép Vần
                          </Badge>
                        ) : isReading ? (
                          <Badge variant="jade" className="mb-1.5">
                            Tập Đọc Thơ
                          </Badge>
                        ) : null}

                        <div className="relative flex items-center justify-center">
                          {isCurrent ? (
                            <img
                              src={buddy.image}
                              alt={`${buddy.name} đang chờ bé ở bài này`}
                              className="pointer-events-none absolute -left-14 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full object-cover ring-3 ring-white shadow-craft-md sm:-left-16 sm:h-14 sm:w-14"
                            />
                          ) : null}

                          <Link
                            to={`/bai-hoc/${lesson.id}`}
                            onClick={() => audioEngine.playWoodTap(480 + idx * 45)}
                            className={cn(
                              'tile-tactile group flex h-24 w-24 flex-col items-center justify-center font-display font-extrabold',
                              isReview ? 'rounded-3xl' : isReading ? 'rounded-[28px]' : 'rounded-full',
                              stars > 0 ? 'tile-bamboo-solid' : style.node,
                              isCurrent && 'ring-4 ring-honey/80 ring-offset-4 ring-offset-card'
                            )}
                            aria-label={`Mở bài học ${lesson.title}: ${lesson.subtitle}`}
                          >
                            {stars > 0 ? (
                              <Check className="h-9 w-9" strokeWidth={3} />
                            ) : isReview ? (
                              <Grid2x2 className="h-9 w-9" strokeWidth={2.3} />
                            ) : isReading ? (
                              <BookOpenText className="h-9 w-9" strokeWidth={2.3} />
                            ) : (
                              <span className="text-2xl">{lesson.focusPhonemes[0]}</span>
                            )}
                          </Link>
                        </div>

                        <div className="mt-2.5 max-w-[260px] rounded-2xl bg-card/85 px-3 py-1.5 text-center shadow-craft-sm backdrop-blur-xs">
                          <p className="font-display text-base font-extrabold text-foreground">
                            {lesson.title}
                          </p>
                          <p className="text-xs font-semibold text-muted-foreground">
                            {lesson.subtitle}
                          </p>
                          <div
                            className="mt-1 flex items-center justify-center gap-1"
                            aria-label={`${stars} trên 3 sao`}
                          >
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                className={cn(
                                  'h-4 w-4',
                                  n <= stars ? 'fill-honey text-honey' : 'text-border'
                                )}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* ================= TRACK B: FULL 125-LESSON PRE-GRADE-1 PATH ================= */
        <div className="mt-6 space-y-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={sgkQuery}
              onChange={(e) => setSgkQuery(e.target.value)}
              placeholder="Tìm bài học (vd: Bài 96, iêu, cánh diều, chữ hoa)..."
              aria-label="Tìm kiếm trong 125 bài học"
              className="h-12 rounded-2xl bg-card pl-10 pr-4 text-base font-semibold shadow-craft-sm"
            />
          </div>

          {sgkQuery.trim().length > 0 ? (
            <div className="space-y-3">
              <p className="font-display text-sm font-bold text-muted-foreground">
                Tìm thấy <strong className="text-foreground">{filteredSgkLessons.length}</strong>{' '}
                bài học khớp “{sgkQuery.trim()}”
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSgkLessons.map((lesson) => {
                  const stars = state.completedLessons[lesson.id] ?? 0;
                  return (
                    <Link
                      key={lesson.id}
                      to={`/bai-hoc/${lesson.id}`}
                      onClick={() => audioEngine.playWoodTap(500)}
                      className="flex min-h-[108px] flex-col justify-between rounded-2xl border border-border/80 bg-card p-4 shadow-craft-sm transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-craft-md"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Badge variant={lesson.volume === 1 ? 'default' : 'jade'}>
                          Phần {lesson.sectionId.replace('sec-', '')} · Bài {lesson.lessonNumber}
                        </Badge>
                        {stars > 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-honey-ink">
                            <Star className="h-3.5 w-3.5 fill-honey text-honey" /> {stars}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-2">
                        <p className="font-display text-base font-extrabold text-foreground">
                          {lesson.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-muted-foreground">
                          {lesson.subtitle}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleSgkSections.map((sec) => {
                const style = STAGE_STYLES[sec.accentToken];
                const secLessons = SGK_125_LESSONS.filter((l) => l.sectionId === sec.id);
                const doneCount = secLessons.filter(
                  (l) => (state.completedLessons[l.id] ?? 0) > 0
                ).length;
                const pct =
                  secLessons.length > 0 ? Math.round((doneCount / secLessons.length) * 100) : 0;
                const isOpen = openSectionId === sec.id;

                return (
                  <Card
                    key={sec.id}
                    className="overflow-hidden border border-border/80 bg-card shadow-craft-md"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(470);
                        setOpenSectionId(isOpen ? '' : sec.id);
                      }}
                      aria-expanded={isOpen}
                      className="flex w-full flex-col gap-3 p-4 text-left transition-colors hover:bg-muted/35 cursor-pointer sm:flex-row sm:items-center sm:justify-between sm:p-5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={style.badge}>
                            Bài {sec.lessonRange[0]}–{sec.lessonRange[1]}
                          </Badge>
                          <span className="font-display text-xs font-bold tabular-nums text-muted-foreground">
                            {doneCount}/{secLessons.length} bài hoàn thành
                          </span>
                        </div>
                        <h2 className="mt-1.5 font-display text-lg font-extrabold text-foreground sm:text-xl">
                          {sec.title}
                        </h2>
                        <p className="mt-0.5 text-xs font-semibold text-muted-foreground sm:text-sm">
                          {sec.description}
                        </p>
                        <div className="mt-3 max-w-md">
                          <Progress value={Math.max(pct, doneCount > 0 ? 8 : 0)} />
                        </div>
                      </div>

                      <div className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-border bg-background px-4 py-2 font-display text-xs font-extrabold text-foreground shadow-craft-sm">
                        <span>{isOpen ? 'Thu gọn' : `Mở ${secLessons.length} bài`}</span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </button>

                    {isOpen ? (
                      <div className="border-t border-border/70 bg-background/60 p-4 sm:p-5">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {secLessons.map((lesson) => {
                            const stars = state.completedLessons[lesson.id] ?? 0;
                            const isReview = lesson.kind === 'review';
                            const isRare = lesson.kind === 'rare_rimes';
                            const isP19 = lesson.lessonNumber === 96;

                            return (
                              <Link
                                key={lesson.id}
                                to={`/bai-hoc/${lesson.id}`}
                                onClick={() => audioEngine.playWoodTap(510)}
                                className={cn(
                                  'group flex min-h-[112px] flex-col justify-between rounded-2xl border p-3.5 shadow-craft-sm transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-craft-md',
                                  stars > 0
                                    ? 'border-bamboo/40 bg-bamboo-soft/35'
                                    : isP19
                                      ? 'border-coral/45 bg-coral-soft/30'
                                      : 'border-border/80 bg-card'
                                )}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="inline-flex h-7 items-center rounded-lg bg-muted px-2 font-display text-xs font-extrabold tabular-nums text-foreground">
                                      Bài {lesson.lessonNumber}
                                    </span>
                                    {isReview ? (
                                      <Badge variant="ocean" className="px-2 py-0.5 text-[10px]">
                                        Ôn tập
                                      </Badge>
                                    ) : isRare ? (
                                      <Badge variant="plum" className="px-2 py-0.5 text-[10px]">
                                        Vần nâng cao
                                      </Badge>
                                    ) : isP19 ? (
                                      <Badge variant="default" className="px-2 py-0.5 text-[10px]">
                                        Vần song sinh
                                      </Badge>
                                    ) : null}
                                  </div>

                                  <span className="text-[11px] font-bold text-muted-foreground">
                                    {lesson.kind === 'letter'
                                      ? 'Chữ cái'
                                      : lesson.kind === 'tone'
                                        ? 'Dấu thanh'
                                        : lesson.kind === 'review'
                                          ? 'Tổng ôn'
                                          : lesson.kind === 'uppercase'
                                            ? 'Chữ hoa'
                                            : 'Ghép vần'}
                                  </span>
                                </div>

                                <div className="mt-2">
                                  <p className="font-display text-base font-extrabold text-foreground group-hover:text-coral">
                                    {lesson.focusItems.slice(0, 4).join(' · ')}
                                  </p>
                                  <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-muted-foreground">
                                    {lesson.subtitle}
                                  </p>
                                </div>

                                <div className="mt-2.5 flex items-center justify-between">
                                  <div className="flex items-center gap-0.5">
                                    {[1, 2, 3].map((n) => (
                                      <Star
                                        key={n}
                                        className={cn(
                                          'h-3.5 w-3.5',
                                          n <= stars ? 'fill-honey text-honey' : 'text-border'
                                        )}
                                      />
                                    ))}
                                  </div>
                                  <span className="font-display text-xs font-extrabold text-ocean-ink">
                                    Vào chơi →
                                  </span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Stage Parent Tips Dialog */}
      <Dialog open={Boolean(guideStage)} onOpenChange={(o) => !o && setGuideStage(null)}>
        <DialogContent>
          {guideStage ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={STAGE_STYLES[guideStage.accentToken].badge}>
                    {guideStage.ageHint}
                  </Badge>
                  <Badge variant="outline">{guideStage.sgkReference}</Badge>
                </div>
                <DialogTitle className="mt-2">{guideStage.title}</DialogTitle>
                <DialogDescription>{guideStage.guidebookSummary}</DialogDescription>
              </DialogHeader>
              <div className="mt-4 space-y-2.5">
                <p className="font-display text-sm font-bold text-foreground">
                  Mẹo đồng hành cùng bé:
                </p>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {guideStage.guidebookTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-xl bg-muted/65 p-3">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
