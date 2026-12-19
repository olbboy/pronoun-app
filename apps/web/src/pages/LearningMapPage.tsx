import { AppShell } from '@/components/layout/AppShell';
import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import {
  getCurriculumStages,
  getRecommendedStartStage,
  type LearningStage,
} from '@vanvui/phonics-engine';
import { BookOpen, Check, Play, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const STAGE_STYLES: Record<
  LearningStage['accentToken'],
  { banner: string; node: string; badge: 'default' | 'ocean' | 'honey' | 'bamboo' | 'plum' }
> = {
  coral: { banner: 'bg-coral text-primary-foreground', node: 'tile-coral-solid', badge: 'default' },
  honey: { banner: 'bg-honey text-foreground', node: 'tile-honey-solid', badge: 'honey' },
  ocean: { banner: 'bg-ocean text-primary-foreground', node: 'tile-ocean-solid', badge: 'ocean' },
  bamboo: { banner: 'bg-bamboo text-primary-foreground', node: 'tile-bamboo-solid', badge: 'bamboo' },
  plum: { banner: 'bg-plum text-primary-foreground', node: 'tile-plum-solid', badge: 'plum' },
};

// Gentle winding horizontal offsets matching Mobbin Duolingo Path
const WINDING_OFFSETS = ['translate-x-0', 'sm:translate-x-10 translate-x-6', 'sm:-translate-x-10 -translate-x-6'];

export function LearningMapPage() {
  const { state } = useAppStore();
  const stages = getCurriculumStages();
  const [guideStage, setGuideStage] = useState<LearningStage | null>(null);

  const recommendedStage = getRecommendedStartStage(state.profile?.ageYears ?? 4);
  const buddy = getBuddyMeta(state.profile?.avatarId);

  // Determine the next recommended uncompleted lesson
  const allLessons = stages.flatMap((s) => s.lessons);
  const nextLesson =
    allLessons.find((l) => !state.completedLessons[l.id] && l.stageId >= recommendedStage) ??
    allLessons.find((l) => !state.completedLessons[l.id]) ??
    allLessons[0]!;

  return (
    <AppShell>
      {/* Top Welcome Hero Strip */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl bg-card p-5 shadow-craft-md sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4">
          <img
            src={buddy.image}
            alt={buddy.name}
            className="h-16 w-16 shrink-0 rounded-2xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
          />
          <div>
            <Badge variant="honey">Ngôi Làng Đánh Vần</Badge>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              {state.profile
                ? `Hôm nay bé ${state.profile.displayName} học gì nào?`
                : 'Chọn bài học đầu tiên cùng Gà Nắng'}
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Gợi ý cho bé: <strong className="text-foreground">{nextLesson.title}</strong> ({nextLesson.subtitle})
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

      {/* 5 Progressive Winding SGK Stages */}
      <div className="mt-8 space-y-10">
        {stages.map((stage) => {
          const style = STAGE_STYLES[stage.accentToken];
          const stageCompletedCount = stage.lessons.filter((l) => (state.completedLessons[l.id] ?? 0) > 0).length;

          return (
            <section key={stage.id} aria-labelledby={`stage-heading-${stage.id}`}>
              {/* Sticky Stage Banner with Guidebook Button (Mobbin Duolingo pattern) */}
              <div
                className={cn(
                  'sticky top-[4.5rem] z-10 flex items-center justify-between gap-3 rounded-3xl px-5 py-4 shadow-craft-md',
                  style.banner
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xs font-extrabold uppercase tracking-wider opacity-90">
                      {stage.ageHint}
                    </span>
                    <span className="rounded-full bg-black/15 px-2.5 py-0.5 font-display text-xs font-bold tabular-nums">
                      {stageCompletedCount}/{stage.lessons.length} bài
                    </span>
                  </div>
                  <h2 id={`stage-heading-${stage.id}`} className="mt-1 font-display text-lg font-extrabold sm:text-xl">
                    {stage.title}
                  </h2>
                  <p className="text-xs font-semibold opacity-90 sm:text-sm">{stage.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => setGuideStage(stage)}
                  aria-label={`Sổ tay sư phạm ${stage.title}`}
                  className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-black/15 px-3.5 py-2 font-display text-xs font-bold transition-colors hover:bg-black/25 cursor-pointer sm:text-sm"
                >
                  <BookOpen className="h-4 w-4" />
                  <span className="hidden sm:inline">Sổ tay</span>
                </button>
              </div>

              {/* Winding Tactile Stepping-Stone Nodes */}
              <div className="relative mx-auto mt-6 flex max-w-md flex-col items-center gap-6 py-2">
                {stage.lessons.map((lesson, idx) => {
                  const stars = state.completedLessons[lesson.id] ?? 0;
                  const isCurrent = lesson.id === nextLesson.id;
                  const offset = WINDING_OFFSETS[idx % WINDING_OFFSETS.length];

                  return (
                    <div
                      key={lesson.id}
                      className={cn('relative flex flex-col items-center', offset)}
                    >
                      {isCurrent ? (
                        <div className="mb-2 inline-flex items-center gap-1 rounded-full bg-foreground px-3.5 py-1 font-display text-xs font-extrabold tracking-wide text-background shadow-craft-sm">
                          <Sparkles className="h-3.5 w-3.5 text-honey" />
                          <span>HỌC NGAY</span>
                        </div>
                      ) : null}

                      <Link
                        to={`/bai-hoc/${lesson.id}`}
                        onClick={() => audioEngine.playWoodTap(480 + idx * 45)}
                        className={cn(
                          'tile-tactile group flex h-24 w-24 flex-col items-center justify-center rounded-full font-display font-extrabold',
                          stars > 0 ? 'tile-bamboo-solid' : style.node,
                          isCurrent && 'ring-4 ring-honey/70 ring-offset-4 ring-offset-background'
                        )}
                        aria-label={`Mở bài học ${lesson.title}: ${lesson.subtitle}`}
                      >
                        {stars > 0 ? (
                          <Check className="h-9 w-9" strokeWidth={3} />
                        ) : (
                          <span className="text-2xl">{lesson.focusPhonemes[0]}</span>
                        )}
                      </Link>

                      <div className="mt-2.5 text-center">
                        <p className="font-display text-base font-extrabold text-foreground">
                          {lesson.title}
                        </p>
                        <p className="text-xs font-semibold text-muted-foreground">{lesson.subtitle}</p>
                        <div className="mt-1 flex items-center justify-center gap-1" aria-label={`${stars} trên 3 sao`}>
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

      {/* Stage Pedagogical Guidebook Dialog */}
      <Dialog open={Boolean(guideStage)} onOpenChange={(o) => !o && setGuideStage(null)}>
        <DialogContent>
          {guideStage ? (
            <>
              <DialogHeader>
                <Badge variant={STAGE_STYLES[guideStage.accentToken].badge}>{guideStage.ageHint}</Badge>
                <DialogTitle className="mt-1">{guideStage.title}</DialogTitle>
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
