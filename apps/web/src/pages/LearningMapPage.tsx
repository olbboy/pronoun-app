import { AppShell } from '@/components/layout/AppShell';
import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import {
  getCurriculumStages,
  getRecommendedStartStage,
  type LearningStage,
} from '@vanvui/phonics-engine';
import { ArrowRight, BookOpen, BookOpenText, Check, Grid2x2, Play, Sparkles, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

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

// Gentle winding horizontal offsets matching Mobbin Duolingo Path
const WINDING_OFFSETS = [
  'translate-x-0',
  'translate-x-5 sm:translate-x-10',
  '-translate-x-5 sm:-translate-x-10',
  'translate-x-3 sm:translate-x-6',
];

type VolumeFilter = 'all' | '1' | '2';

export function LearningMapPage() {
  const { state } = useAppStore();
  const stages = getCurriculumStages();
  const [guideStage, setGuideStage] = useState<LearningStage | null>(null);
  const [volumeFilter, setVolumeFilter] = useState<VolumeFilter>('all');

  const recommendedStage = getRecommendedStartStage(state.profile?.ageYears ?? 4);
  const buddy = getBuddyMeta(state.profile?.avatarId);

  const allLessons = useMemo(() => stages.flatMap((s) => s.lessons), [stages]);
  const nextLesson =
    allLessons.find((l) => !state.completedLessons[l.id] && l.stageId >= recommendedStage) ??
    allLessons.find((l) => !state.completedLessons[l.id]) ??
    allLessons[0]!;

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
            <Badge variant="honey">2 Tập · 6 Chặng · 23 Bài Học</Badge>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              {state.profile
                ? `Hôm nay bé ${state.profile.displayName} học gì nào?`
                : 'Hành trình Đánh Vần & Tập Đọc'}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Gợi ý tiếp theo: <strong className="text-foreground">{nextLesson.title}</strong> ({nextLesson.subtitle})
            </p>
          </div>
        </div>

        <Button asChild size="lg" variant="bamboo" className="min-h-14 shrink-0">
          <Link to={`/bai-hoc/${nextLesson.id}`}>
            <Play className="h-5 w-5 fill-current" />
            <span>Học bài tiếp theo</span>
          </Link>
        </Button>
      </section>

      {/* 2-Volume SGK Filter Tabs (Tập 1 · Chữ & Vần cơ bản vs Tập 2 · Vần khó & Tập đọc) */}
      <div className="mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Tabs value={volumeFilter} onValueChange={(v) => setVolumeFilter(v as VolumeFilter)}>
          <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
            <TabsTrigger value="all" className="px-2 text-xs sm:px-4 sm:text-sm">
              Tất cả (6)
            </TabsTrigger>
            <TabsTrigger value="1" className="px-2 text-xs tabular-nums sm:px-4 sm:text-sm">
              Tập 1 ({vol1Stats.done}/{vol1Stats.total})
            </TabsTrigger>
            <TabsTrigger value="2" className="px-2 text-xs tabular-nums sm:px-4 sm:text-sm">
              Tập 2 ({vol2Stats.done}/{vol2Stats.total})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button asChild variant="outline" size="default" className="shrink-0">
          <Link to="/tap-doc">
            <BookOpenText className="h-4 w-4 text-jade" />
            <span>Mở Góc Tập Đọc & Câu Đố</span>
          </Link>
        </Button>
      </div>

      {/* 6 Progressive Winding SGK Stages */}
      <div className="mt-7 space-y-10">
        {visibleStages.map((stage) => {
          const style = STAGE_STYLES[stage.accentToken];
          const stageCompletedCount = stage.lessons.filter(
            (l) => (state.completedLessons[l.id] ?? 0) > 0
          ).length;

          return (
            <section key={stage.id} aria-labelledby={`stage-heading-${stage.id}`}>
              {/* Compact Sticky Stage Banner with Guidebook Button */}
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

              {/* Winding Tactile Stepping-Stone Nodes with Subtle Connecting Trail */}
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
                  const isCurrent = lesson.id === nextLesson.id;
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

      {/* Heritage Reading Room Callout Banner */}
      <Card className="mt-10 flex flex-col items-start justify-between gap-4 border border-jade/30 bg-jade-soft/45 p-5 shadow-craft-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-jade text-primary-foreground shadow-craft-sm">
            <BookOpenText className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-lg font-extrabold text-foreground">
              Thư viện Thơ, Đồng Dao & Câu Đố SGK 1990–1996
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Bé chạm vào từng tiếng trong bài <em>Em yêu cô giáo</em>, <em>Cái Bống</em>, <em>Chim Sâu</em> hoặc thử giải câu đố dân gian kèm giọng đọc song miền.
            </p>
          </div>
        </div>
        <Button asChild variant="default" size="default" className="shrink-0">
          <Link to="/tap-doc">
            <span>Khám phá ngay</span>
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
