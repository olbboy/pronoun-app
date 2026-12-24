import { AppShell } from '@/components/layout/AppShell';
import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { PoemOfTheDayCard } from '@/components/poems/PoemOfTheDayCard';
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
  SlidersHorizontal,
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
  'translate-x-7 sm:translate-x-14',
  '-translate-x-7 sm:-translate-x-14',
  'translate-x-3 sm:translate-x-8',
];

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
  const [showPathTools, setShowPathTools] = useState(false);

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
      {/* 1. Compact Illustrated Village World Welcome Banner (Keeps Stage 1 Trail Above the Fold!) */}
      <section className="relative overflow-hidden rounded-[28px] border border-border/75 bg-card shadow-craft-lg">
        <img
          src="/illustrations/hero-village.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-28 sm:opacity-36"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-card/96 via-card/88 to-card/65"
        />

        <div className="relative flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-6 short:p-3.5">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="relative shrink-0">
              <img
                src={buddy.image}
                alt={buddy.name}
                loading="eager"
                className="h-16 w-16 rounded-[20px] object-cover outline outline-1 -outline-offset-1 outline-black/10 shadow-craft-md sm:h-18 sm:w-18 short:h-14 short:w-14"
              />
              <button
                type="button"
                onClick={() => void audioEngine.playPraise('welcome')}
                aria-label="Nghe bạn đồng hành chào bé"
                className="tile-tactile tile-honey-solid absolute -bottom-1.5 -right-1.5 inline-flex h-9 w-9 items-center justify-center rounded-full ring-2 ring-card cursor-pointer"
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
              <h1 className="mt-1 font-display text-xl font-extrabold text-foreground sm:text-2xl md:text-3xl short:text-xl">
                {state.profile
                  ? `Chào bé ${state.profile.displayName}! Hôm nay chơi gì nào?`
                  : 'Chào mừng đến Ngôi Làng Vần Vui!'}
              </h1>
              <p className="mt-0.5 truncate text-xs font-semibold text-muted-foreground sm:text-sm">
                Tiếp theo: <strong className="text-foreground">{heroNextTitle}</strong> ·{' '}
                {heroNextSubtitle}
              </p>
            </div>
          </div>

          <Button
            asChild
            size="lg"
            variant="bamboo"
            className="min-h-13 shrink-0 rounded-2xl ps-5 pe-6 sm:min-h-14"
          >
            <Link to={heroNextHref}>
              <Play className="h-5 w-5 translate-x-[1.5px] fill-current" />
              <span>Chơi bài tiếp theo</span>
            </Link>
          </Button>
        </div>
      </section>

      {/* The phone dock has no room for Đồng Thơ, so today's poem is its way in. */}
      <PoemOfTheDayCard className="mt-3 sm:hidden short:flex" />

      {/* 2. Unified Compact Control Strip (Track Switcher + Filter + 3D Mountain Map — Zero Vertical Bloat!) */}
      <div className="mt-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          {/* Segmented Track Pill Toggle */}
          <div
            role="group"
            aria-label="Chọn nhịp học phù hợp độ tuổi"
            className="inline-flex min-w-0 flex-1 items-center gap-1 rounded-2xl border border-border/75 bg-card p-1 shadow-craft-sm sm:w-auto sm:flex-initial"
          >
            <button
              type="button"
              onClick={() => handleSwitchTrack('preschool')}
              aria-pressed={activeTrack === 'preschool'}
              className={cn(
                'inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs font-extrabold transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:flex-initial sm:text-sm',
                activeTrack === 'preschool'
                  ? 'bg-coral text-primary-foreground shadow-craft-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                Mầm non<span className="hidden sm:inline short:hidden"> (23 bài)</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchTrack('sgk_full')}
              aria-pressed={activeTrack === 'sgk_full'}
              className={cn(
                'inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display text-xs font-extrabold transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:flex-initial sm:text-sm',
                activeTrack === 'sgk_full'
                  ? 'bg-jade text-primary-foreground shadow-craft-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <BookOpenText className="h-3.5 w-3.5 shrink-0" />
              <span>
                Lớp 1<span className="hidden sm:inline short:hidden"> (125 bài)</span>
              </span>
            </button>
          </div>

          {/* Phone only: the grown-up filters fold behind one quiet button, so the first screen
              belongs to the child (greeting, one big Play button, the path). */}
          <Button
            type="button"
            size="icon"
            variant={showPathTools ? 'honey' : 'outline'}
            className="h-14 w-14 shrink-0 rounded-2xl sm:hidden short:inline-flex!"
            onClick={() => {
              audioEngine.playWoodTap(520);
              setShowPathTools((v) => !v);
            }}
            aria-expanded={showPathTools}
            aria-controls="path-tools"
            aria-label={showPathTools ? 'Ẩn bộ lọc và bản đồ núi' : 'Mở bộ lọc và bản đồ núi'}
          >
            <SlidersHorizontal className="h-5 w-5" />
          </Button>
        </div>

        <div
          id="path-tools"
          className={cn(
            'flex-wrap items-center justify-between gap-2 sm:justify-end',
            showPathTools ? 'flex' : 'hidden sm:flex short:hidden!'
          )}
        >
          <Tabs value={volumeFilter} onValueChange={(v) => setVolumeFilter(v as VolumeFilter)}>
            <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
              <TabsTrigger value="all" className="whitespace-nowrap px-2 text-xs sm:px-3.5">
                Tất cả
              </TabsTrigger>
              <TabsTrigger value="1" className="whitespace-nowrap px-2 text-xs tabular-nums sm:px-3.5">
                <span>Cơ bản</span>
                <span className="ml-1 hidden sm:inline">
                  {activeTrack === 'sgk_full' ? '(1–80)' : `(${vol1Stats.done}/${vol1Stats.total})`}
                </span>
              </TabsTrigger>
              <TabsTrigger value="2" className="whitespace-nowrap px-2 text-xs tabular-nums sm:px-3.5">
                <span>Nâng cao</span>
                <span className="ml-1 hidden sm:inline">
                  {activeTrack === 'sgk_full' ? '(81–125)' : `(${vol2Stats.done}/${vol2Stats.total})`}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            type="button"
            size="sm"
            variant={showTopo3D ? 'honey' : 'outline'}
            className="min-h-11 shrink-0 rounded-2xl"
            onClick={() => {
              audioEngine.playWoodTap(520);
              setShowTopo3D((v) => !v);
            }}
            aria-expanded={showTopo3D}
          >
            <Mountain className="h-4 w-4" />
            <span>{showTopo3D ? 'Ẩn núi 3D' : 'Bản đồ núi 3D'}</span>
          </Button>
        </div>
      </div>

      {showTopo3D ? (
        <section className="mt-4" aria-label="Bản đồ 6 ngọn núi đánh vần">
          <Suspense
            fallback={
              <div className="flex h-[320px] items-center justify-center rounded-[28px] border border-border/80 bg-card font-display text-sm font-bold text-muted-foreground">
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
        <div className="mt-5 space-y-6">
          {visibleStages.map((stage) => {
            const style = STAGE_STYLES[stage.accentToken];
            const stageCompletedCount = stage.lessons.filter(
              (l) => (state.completedLessons[l.id] ?? 0) > 0
            ).length;
            const stagePct = Math.round(
              (stageCompletedCount / Math.max(1, stage.lessons.length)) * 100
            );

            return (
              <section
                key={stage.id}
                aria-labelledby={`stage-heading-${stage.id}`}
                className={cn(
                  'relative overflow-hidden rounded-[28px] border p-4 shadow-craft-md sm:p-6',
                  style.biomeCard
                )}
              >
                {/* Clean Stage Signpost + Mini Progress Bar */}
                <div
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-[20px] px-4 py-3.5 shadow-craft-sm sm:px-5 sm:py-4',
                    style.banner
                  )}
                >
                  <div className="min-w-0 flex-1">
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
                    <div
                      aria-hidden="true"
                      className="mt-2 h-1.5 max-w-[200px] overflow-hidden rounded-full bg-black/15"
                    >
                      <div
                        className="h-full rounded-full bg-white/85 transition-[width] duration-300 ease-[var(--ease-ui)]"
                        style={{ width: `${stagePct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGuideStage(stage)}
                    aria-label={`Mẹo cho ba mẹ ${stage.title}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl bg-black/15 px-3 py-2 font-display text-xs font-bold transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] hover:bg-black/25 enabled:active:scale-[0.96] cursor-pointer sm:min-h-12 sm:px-3.5 sm:text-sm"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span className="hidden sm:inline">Mẹo ba mẹ</span>
                  </button>
                </div>

                {/* Illustrated Curved Stepping-Stone Village Trail */}
                <div className="relative mx-auto mt-6 flex max-w-lg flex-col items-center gap-7 py-2">
                  {/* Soft Double-Layer Storybook Footpath Ribbon */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 180 420"
                    preserveAspectRatio="none"
                    className={cn(
                      'pointer-events-none absolute inset-y-8 left-1/2 z-0 h-[calc(100%-4rem)] w-48 -translate-x-1/2',
                      style.pathStroke
                    )}
                  >
                    <path
                      d="M 90 0 C 165 95, 15 190, 90 285 C 145 345, 55 380, 90 420"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="22"
                      strokeLinecap="round"
                      opacity="0.22"
                    />
                    <path
                      d="M 90 0 C 165 95, 15 190, 90 285 C 145 345, 55 380, 90 420"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeDasharray="10 14"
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
                              loading="eager"
                              className="pointer-events-none absolute -left-16 top-1/2 h-13 w-13 -translate-y-1/2 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10 ring-3 ring-card shadow-craft-md sm:-left-18 sm:h-15 sm:w-15"
                            />
                          ) : null}

                          <Link
                            to={`/bai-hoc/${lesson.id}`}
                            onClick={() => audioEngine.playWoodTap(480 + idx * 45)}
                            className={cn(
                              'tile-tactile group flex h-24 w-24 flex-col items-center justify-center font-display font-extrabold active:scale-[0.96]',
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

                        <div className="mt-2.5 max-w-[260px] rounded-2xl border border-border/60 bg-card/92 px-3.5 py-2 text-center shadow-craft-sm backdrop-blur-xs">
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
