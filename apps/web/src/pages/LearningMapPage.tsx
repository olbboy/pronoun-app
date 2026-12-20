import { AppShell } from '@/components/layout/AppShell';
import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
  ArrowRight,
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
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

const TopographyMap3D = lazy(() =>
  import('@/components/three/TopographyMap3D').then((m) => ({ default: m.TopographyMap3D }))
);

const STAGE_STYLES: Record<
  LearningStage['accentToken'],
  { banner: string; node: string; badge: 'default' | 'ocean' | 'honey' | 'bamboo' | 'plum' | 'jade' }
> = {
  coral: { banner: 'bg-coral text-primary-foreground', node: 'tile-coral-solid', badge: 'default' },
  honey: { banner: 'bg-honey text-foreground', node: 'tile-honey-solid', badge: 'honey' },
  ocean: { banner: 'bg-ocean text-primary-foreground', node: 'tile-ocean-solid', badge: 'ocean' },
  bamboo: { banner: 'bg-bamboo text-primary-foreground', node: 'tile-bamboo-solid', badge: 'bamboo' },
  plum: { banner: 'bg-plum text-primary-foreground', node: 'tile-plum-solid', badge: 'plum' },
  jade: { banner: 'bg-jade text-primary-foreground', node: 'tile-jade-solid', badge: 'jade' },
};

const WINDING_OFFSETS = [
  'translate-x-0',
  'translate-x-5 sm:translate-x-10',
  '-translate-x-5 sm:-translate-x-10',
  'translate-x-3 sm:translate-x-6',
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

  // Support deep link `/hoc?track=sgk_full` or `/hoc?track=preschool`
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

  // Preschool 23-lesson path
  const allPreschoolLessons = useMemo(() => stages.flatMap((s) => s.lessons), [stages]);
  const nextPreschoolLesson =
    allPreschoolLessons.find((l) => !state.completedLessons[l.id] && l.stageId >= recommendedStage) ??
    allPreschoolLessons.find((l) => !state.completedLessons[l.id]) ??
    allPreschoolLessons[0]!;

  // Full 125-lesson SGK path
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
      {/* Top Welcome Hero Strip */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-border/70 bg-card p-5 shadow-craft-md sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4">
          <img
            src={buddy.image}
            alt={buddy.name}
            className="h-16 w-16 shrink-0 rounded-2xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
          />
          <div className="min-w-0">
            <Badge variant={activeTrack === 'sgk_full' ? 'jade' : 'honey'}>
              {activeTrack === 'sgk_full'
                ? `Lộ trình Toàn diện · ${sgkCompletedTotal}/125 bài`
                : 'Lộ trình Rút gọn · 6 Chặng · 23 Bài'}
            </Badge>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              {state.profile
                ? `Hôm nay bé ${state.profile.displayName} học gì nào?`
                : 'Hành trình Đánh Vần & Tập Đọc'}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Gợi ý tiếp theo: <strong className="text-foreground">{heroNextTitle}</strong> ({heroNextSubtitle})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            size="lg"
            variant={showTopo3D ? 'honey' : 'outline'}
            className="min-h-14"
            onClick={() => {
              audioEngine.playWoodTap(520);
              setShowTopo3D((v) => !v);
            }}
            aria-expanded={showTopo3D}
          >
            <Mountain className="h-5 w-5" />
            <span>Bản Đồ Sóng Âm 3D</span>
          </Button>
          <Button asChild size="lg" variant="bamboo" className="min-h-14 shrink-0">
            <Link to={heroNextHref}>
              <Play className="h-5 w-5 fill-current" />
              <span>Học bài tiếp theo</span>
            </Link>
          </Button>
        </div>
      </section>

      {showTopo3D && (
        <section className="mt-5" aria-label="Bản đồ địa hình sóng âm 3D">
          <Suspense
            fallback={
              <div className="flex h-[320px] items-center justify-center rounded-[2rem] border border-slate-700 bg-[#0d1924] font-display text-sm font-bold text-teal-100">
                Đang mở Bản Đồ Sóng Âm 3D...
              </div>
            }
          >
            <TopographyMap3D compact />
          </Suspense>
        </section>
      )}

      {/* Mobbin Uxcel Course Switcher: Preschool (23 lessons) <-> Full SGK 1990–1996 (125 lessons) */}
      <section aria-label="Chọn chế độ lộ trình" className="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => handleSwitchTrack('preschool')}
          className={cn(
            'tile-tactile flex min-h-16 items-center justify-between gap-3 rounded-2xl border p-4 text-left cursor-pointer',
            activeTrack === 'preschool'
              ? 'border-coral/50 bg-coral-soft/65 shadow-craft-sm ring-2 ring-coral/35'
              : 'border-border bg-card hover:bg-muted/60'
          )}
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-coral-ink">
              <Sparkles className="h-3.5 w-3.5" /> Chế độ 1 · 3–5 tuổi
            </span>
            <p className="mt-0.5 font-display text-base font-extrabold text-foreground sm:text-lg">
              Lộ trình Rút gọn (23 bài)
            </p>
            <p className="text-xs font-semibold text-muted-foreground">
              6 chặng nhẹ nhàng, ghép tiếng nhanh không bị ngợp.
            </p>
          </div>
          {activeTrack === 'preschool' ? (
            <Badge variant="default" className="shrink-0">Đang chọn</Badge>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTrack('sgk_full')}
          className={cn(
            'tile-tactile flex min-h-16 items-center justify-between gap-3 rounded-2xl border p-4 text-left cursor-pointer',
            activeTrack === 'sgk_full'
              ? 'border-jade/55 bg-jade-soft/65 shadow-craft-sm ring-2 ring-jade/35'
              : 'border-border bg-card hover:bg-muted/60'
          )}
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-jade-ink">
              <BookOpenText className="h-3.5 w-3.5 shrink-0" /> Chế độ 2 · 5–7 tuổi
            </span>
            <p className="mt-0.5 font-display text-base font-extrabold text-foreground sm:text-lg">
              Lộ trình Toàn diện (125 bài)
            </p>
            <p className="text-xs font-semibold text-muted-foreground">
              Trọn 125 bài (153 vần) + 36 Tập đọc + 8 Câu đố.
            </p>
          </div>
          {activeTrack === 'sgk_full' ? (
            <Badge variant="jade" className="shrink-0">Đang chọn</Badge>
          ) : null}
        </button>
      </section>

      {/* Filter Bar + Quick Reading Room Entry */}
      <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs value={volumeFilter} onValueChange={(v) => setVolumeFilter(v as VolumeFilter)}>
          <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
            <TabsTrigger value="all" className="px-2 text-xs sm:px-4 sm:text-sm">
              {activeTrack === 'sgk_full' ? 'Tất cả (125)' : 'Tất cả (6)'}
            </TabsTrigger>
            <TabsTrigger value="1" className="px-2 text-xs tabular-nums sm:px-4 sm:text-sm">
              {activeTrack === 'sgk_full' ? 'Cơ bản (1–80)' : `Cơ bản (${vol1Stats.done}/${vol1Stats.total})`}
            </TabsTrigger>
            <TabsTrigger value="2" className="px-2 text-xs tabular-nums sm:px-4 sm:text-sm">
              {activeTrack === 'sgk_full' ? 'Nâng cao (81–125)' : `Nâng cao (${vol2Stats.done}/${vol2Stats.total})`}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button asChild variant="outline" size="default" className="shrink-0">
          <Link to="/tap-doc">
            <BookOpenText className="h-4 w-4 text-jade" />
            <span>36 Tập Đọc, 8 Câu Đố & Chính Tả</span>
          </Link>
        </Button>
      </div>

      {/* ================= TRACK A: PRESCHOOL 23-LESSON WINDING PATH ================= */}
      {activeTrack === 'preschool' ? (
        <div className="mt-7 space-y-10">
          {visibleStages.map((stage) => {
            const style = STAGE_STYLES[stage.accentToken];
            const stageCompletedCount = stage.lessons.filter(
              (l) => (state.completedLessons[l.id] ?? 0) > 0
            ).length;

            return (
              <section key={stage.id} aria-labelledby={`stage-heading-${stage.id}`}>
                <div
                  className={cn(
                    'sticky top-[4.25rem] z-10 flex items-center justify-between gap-3 rounded-3xl px-4 py-3.5 shadow-craft-md sm:px-5 sm:py-4',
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
                    aria-label={`Sổ tay sư phạm ${stage.title}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl bg-black/15 px-3 py-2 font-display text-xs font-bold transition-colors hover:bg-black/25 cursor-pointer sm:min-h-12 sm:px-3.5 sm:text-sm"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span className="hidden sm:inline">Sổ tay</span>
                  </button>
                </div>

                <div className="relative mx-auto mt-6 flex max-w-md flex-col items-center gap-7 py-2">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 120 400"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-y-8 left-1/2 -z-0 h-[calc(100%-4rem)] w-28 -translate-x-1/2 opacity-40"
                  >
                    <path
                      d="M 60 0 C 105 90, 15 180, 60 270 C 95 330, 45 360, 60 400"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeDasharray="8 10"
                      strokeLinecap="round"
                      className="text-border"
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
                          <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-foreground px-3.5 py-1 font-display text-xs font-extrabold tracking-wide text-background shadow-craft-sm">
                            <Sparkles className="h-3.5 w-3.5 text-honey" />
                            <span>HỌC NGAY</span>
                          </div>
                        ) : isReview ? (
                          <Badge variant="ocean" className="mb-1.5">
                            Ôn tập Ma trận
                          </Badge>
                        ) : isReading ? (
                          <Badge variant="jade" className="mb-1.5">
                            Tập đọc Thơ
                          </Badge>
                        ) : null}

                        <Link
                          to={`/bai-hoc/${lesson.id}`}
                          onClick={() => audioEngine.playWoodTap(480 + idx * 45)}
                          className={cn(
                            'tile-tactile group flex h-24 w-24 flex-col items-center justify-center font-display font-extrabold',
                            isReview ? 'rounded-3xl' : isReading ? 'rounded-[28px]' : 'rounded-full',
                            stars > 0 ? 'tile-bamboo-solid' : style.node,
                            isCurrent && 'ring-4 ring-honey/70 ring-offset-4 ring-offset-background'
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

                        <div className="mt-2.5 max-w-[260px] text-center">
                          <p className="font-display text-base font-extrabold text-foreground">
                            {lesson.title}
                          </p>
                          <p className="text-xs font-semibold text-muted-foreground">{lesson.subtitle}</p>
                          {lesson.sgkBadge ? (
                            <p className="mt-0.5 text-[11px] font-bold text-muted-foreground/80">
                              {lesson.sgkBadge}
                            </p>
                          ) : null}
                          <div
                            className="mt-1.5 flex items-center justify-center gap-1"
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
        /* ================= TRACK B: FULL 125-LESSON SGK 1990–1996 (Mobbin Duolingo Sections + Uxcel Accordion + Imprint Cards) ================= */
        <div className="mt-6 space-y-5">
          {/* Quick Search Bar across all 125 lessons */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={sgkQuery}
              onChange={(e) => setSgkQuery(e.target.value)}
              placeholder="Tìm nhanh trong 125 bài (vd: Bài 96, iêu, cánh diều, oay, chữ hoa)..."
              aria-label="Tìm kiếm trong 125 bài học"
              className="h-12 rounded-2xl bg-card pl-10 pr-4 text-sm font-semibold shadow-craft-sm"
            />
          </div>

          {sgkQuery.trim().length > 0 ? (
            /* Direct Search Results Grid */
            <div className="space-y-3">
              <p className="font-display text-sm font-bold text-muted-foreground">
                Tìm thấy <strong className="text-foreground">{filteredSgkLessons.length}</strong> bài học khớp “{sgkQuery.trim()}”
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
            /* 8 Duolingo-style Section Overview Cards with Expandable Lesson Grids */
            <div className="space-y-4">
              {visibleSgkSections.map((sec) => {
                const style = STAGE_STYLES[sec.accentToken];
                const secLessons = SGK_125_LESSONS.filter((l) => l.sectionId === sec.id);
                const doneCount = secLessons.filter(
                  (l) => (state.completedLessons[l.id] ?? 0) > 0
                ).length;
                const pct = secLessons.length > 0 ? Math.round((doneCount / secLessons.length) * 100) : 0;
                const isOpen = openSectionId === sec.id;

                return (
                  <Card
                    key={sec.id}
                    className="overflow-hidden border border-border/80 bg-card shadow-craft-md"
                  >
                    {/* Duolingo Section Overview Header */}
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
                        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </button>

                    {/* Imprint-style Lesson Cards Grid inside Expanded Section */}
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
                                        Vần mở rộng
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
                                    Học bài →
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

      {/* Heritage Reading Room Callout Banner */}
      <Card className="mt-10 flex flex-col items-start justify-between gap-4 border border-jade/30 bg-jade-soft/45 p-5 shadow-craft-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-jade text-primary-foreground shadow-craft-sm">
            <BookOpenText className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-lg font-extrabold text-foreground">
              Trọn bộ 36 Bài Tập Đọc, 8 Câu Đố & 6 Bộ Chính Tả
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Đọc trơn qua 7 chủ đề kèm giọng đọc Bắc – Nam, chạm từng tiếng để đánh vần và làm bài tập điền chữ Chính tả.
            </p>
          </div>
        </div>
        <Button asChild variant="default" size="default" className="shrink-0">
          <Link to="/tap-doc">
            <span>Mở Thư viện Tập Đọc</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </Card>

      {/* Stage Pedagogical Guidebook Dialog */}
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
                <p className="font-display text-sm font-bold text-foreground">Mẹo đồng hành cùng bé:</p>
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
