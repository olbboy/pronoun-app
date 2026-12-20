import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  getSpellAudioKeyForWord,
  spellSyllable,
  tokenizeVietnameseLine,
  type MoralLesson,
  type MoralScenario,
} from '@vanvui/phonics-engine';
import {
  CheckCircle2,
  Heart,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { IllustrationFrame } from './IllustrationCard';

interface MoralLessonCardProps {
  lesson: MoralLesson;
}

/**
 * Deep UI Module: Interactive "Bé Ngoan" Moral Storybook Card (15 Classic Picture-Story Lessons).
 * - Bi-regional studio narration (`ethics/dd-01..15`) with stop toggle
 * - Sequential storybook panels where every Vietnamese word speaks its live syllable breakdown
 * - Interactive "Bé Chọn Việc Ngoan" (Nên làm ✓ vs Cần tránh ✗) Montessori choice mini-game
 */
export function MoralLessonCard({ lesson }: MoralLessonCardProps) {
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [isNarrating, setIsNarrating] = useState(false);
  const [activePanelStep, setActivePanelStep] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ current: number; duration: number } | null>(null);
  const [answers, setAnswers] = useState<
    Record<string, { picked: boolean; correct: boolean }>
  >({});

  useEffect(() => {
    setSelectedWord(null);
    setIsNarrating(false);
    setActivePanelStep(null);
    setProgress(null);
    setAnswers({});
    return () => {
      audioEngine.stopAll();
    };
  }, [lesson.id]);

  const selectedSpelling = useMemo(
    () => (selectedWord ? spellSyllable(selectedWord) : null),
    [selectedWord]
  );

  const solvedCount = useMemo(
    () => Object.values(answers).filter((a) => a.correct).length,
    [answers]
  );

  function formatSec(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function handleNarrateToggle() {
    if (isNarrating) {
      audioEngine.stopAll();
      setIsNarrating(false);
      setActivePanelStep(null);
      setProgress(null);
      return;
    }
    const timings = audioEngine.getClipTimings(lesson.audioKey);
    const fallbackText = [
      `Bài ${lesson.lessonNumber}. ${lesson.title}.`,
      ...lesson.panels.flatMap((p) => p.lines),
      lesson.takeaway,
    ].join(' ');
    setIsNarrating(true);
    setActivePanelStep(null);
    void audioEngine
      .playClipOrSpeak(lesson.audioKey, fallbackText, {
        onTimeUpdate: (cur, dur) => {
          setProgress({ current: cur, duration: dur });
          const matched = timings.find(
            (t) => t.kind === 'panel' && cur >= Math.max(0, t.start - 0.15) && cur <= t.end + 0.35
          );
          setActivePanelStep(matched ? matched.number : null);
        },
      })
      .finally(() => {
        setIsNarrating(false);
        setActivePanelStep(null);
        setProgress(null);
      });
  }

  function handlePlayPanel(step: number, lines: readonly string[]) {
    audioEngine.playWoodTap(490);
    const timings = audioEngine.getClipTimings(lesson.audioKey);
    const slot = timings.find((t) => t.kind === 'panel' && t.number === step);
    const fallbackText = lines.join('. ');
    setIsNarrating(true);
    setActivePanelStep(step);
    void audioEngine
      .playClipOrSpeak(
        slot ? lesson.audioKey : null,
        fallbackText,
        slot
          ? {
              startSec: Math.max(0, slot.start - 0.05),
              endSec: slot.end + 0.2,
              onTimeUpdate: (cur, dur) => setProgress({ current: cur, duration: dur }),
            }
          : undefined
      )
      .finally(() => {
        setIsNarrating(false);
        setActivePanelStep(null);
        setProgress(null);
      });
  }

  function handleTapWord(cleanWord: string) {
    setSelectedWord(cleanWord);
    setIsNarrating(false);
    setActivePanelStep(null);
    setProgress(null);
    audioEngine.playWoodTap(470);
    const clipKey = getSpellAudioKeyForWord(cleanWord);
    const sp = spellSyllable(cleanWord);
    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
  }

  function handlePickScenario(scenario: MoralScenario, pickShouldDo: boolean) {
    const correct = pickShouldDo === scenario.shouldDo;
    setAnswers((prev) => ({ ...prev, [scenario.id]: { picked: pickShouldDo, correct } }));
    setIsNarrating(false);
    setActivePanelStep(null);
    setProgress(null);
    if (correct) {
      audioEngine.playCelebrationChime();
      void audioEngine.playPraise('correct', { delayMs: 280 });
    } else {
      audioEngine.playGentleBoing();
      void audioEngine.playPraise('retry', { delayMs: 240 });
    }
  }

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden rounded-[28px] border border-border/80 bg-card p-5 shadow-craft-md sm:p-7">
        {/* Sunlit Storybook Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4 sm:gap-5">
            <IllustrationFrame
              illustrationKey={lesson.illustrationKey}
              alt={lesson.title}
              priority
              className="h-28 w-28 shrink-0 rounded-[22px] shadow-craft-md sm:h-36 sm:w-36"
            />
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={lesson.accent === 'coral' ? 'default' : lesson.accent}>
                  Bài {lesson.lessonNumber} · {lesson.themeLabel}
                </Badge>
              </div>
              <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight text-foreground sm:text-3xl">
                {lesson.title}
              </h2>
              <p className="mt-1 text-sm font-semibold leading-relaxed text-muted-foreground">
                {lesson.subtitle}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant={isNarrating ? 'outline' : 'honey'}
            size="lg"
            onClick={handleNarrateToggle}
            className="min-h-14 shrink-0"
          >
            {isNarrating ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                <span>Dừng nghe</span>
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5" />
                <span>Nghe cô kể bài học</span>
              </>
            )}
          </Button>
        </div>

        {/* Live Audio Progress Ribbon (only when narrating) */}
        {isNarrating && progress && progress.duration > 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-coral/25 bg-coral-soft/35 px-3.5 py-2">
            <span className="font-display text-xs font-extrabold text-coral-ink">
              {activePanelStep ? `Đang đọc khổ ${activePanelStep}` : 'Cô đang đọc chậm từng khổ'}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-background/80">
              <div
                className="h-full rounded-full bg-coral transition-[width] duration-200 ease-out"
                style={{
                  width: `${Math.min(100, Math.round((progress.current / progress.duration) * 100))}%`,
                }}
              />
            </div>
            <span className="font-display text-xs font-bold tabular-nums text-muted-foreground">
              {formatSec(progress.current)} / {formatSec(progress.duration)}
            </span>
          </div>
        ) : null}

        {/* Subtle Whisper Hint or Active Montessori Phonetic Breakdown Pill */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-coral" />
            <span>Chạm từng chữ để đánh vần, hoặc bấm loa nhỏ ở mỗi khổ để nghe riêng khổ đó</span>
          </p>
          {selectedSpelling ? (
            <button
              type="button"
              onClick={() => handleTapWord(selectedSpelling.raw)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ocean-soft px-3.5 py-1 font-display text-xs font-extrabold text-ocean-ink shadow-craft-sm transition-transform duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>
                {selectedSpelling.raw}: {selectedSpelling.displayText}
              </span>
            </button>
          ) : null}
        </div>

        {/* Sequential Storybook Panels */}
        <div
          className={cn(
            'mt-4 grid gap-3.5',
            lesson.panels.length === 1
              ? 'grid-cols-1'
              : lesson.panels.length === 3
                ? 'grid-cols-1 md:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2'
          )}
        >
          {lesson.panels.map((panel, idx) => {
            const panelStyle =
              panel.kind === 'should_do'
                ? 'border-bamboo/30 bg-bamboo-soft/35'
                : panel.kind === 'avoid'
                  ? 'border-coral/30 bg-coral-soft/35'
                  : 'border-border/75 bg-background/85';
            const badgeStyle =
              panel.kind === 'should_do'
                ? 'bg-bamboo text-primary-foreground'
                : panel.kind === 'avoid'
                  ? 'bg-coral text-primary-foreground'
                  : 'bg-honey text-foreground';
            const spanLastOdd =
              lesson.panels.length > 3 &&
              lesson.panels.length % 2 === 1 &&
              idx === lesson.panels.length - 1;

            const isActivePanel = activePanelStep === panel.step;

            return (
              <div
                key={panel.step}
                className={cn(
                  'rounded-[20px] border p-4 shadow-craft-sm transition-[border-color,box-shadow,background-color] duration-200 ease-[var(--ease-ui)]',
                  panelStyle,
                  spanLastOdd && 'sm:col-span-2',
                  isActivePanel && 'border-coral/70 bg-honey-soft/55 shadow-craft-md ring-2 ring-coral/40'
                )}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-xs font-extrabold tabular-nums',
                        badgeStyle
                      )}
                    >
                      {panel.step}
                    </span>
                    {panel.heading ? (
                      <h3 className="truncate font-display text-sm font-extrabold text-foreground sm:text-base">
                        {panel.heading}
                      </h3>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlayPanel(panel.step, panel.lines)}
                    aria-label={`Nghe khổ ${panel.step}`}
                    className={cn(
                      'inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full border transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                      isActivePanel
                        ? 'border-coral bg-coral text-primary-foreground shadow-craft-sm'
                        : 'border-border/80 bg-card/90 text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1 font-display text-lg font-bold leading-relaxed text-foreground sm:text-xl">
                  {panel.lines.map((line, lineIdx) => {
                    const tokens = tokenizeVietnameseLine(line, lesson.targetRimes);
                    return (
                      <p key={lineIdx} className="flex flex-wrap items-center gap-y-0.5">
                        {tokens.map((tok, tokIdx) => {
                          if (tok.kind === 'punct') return null;
                          const nextTok = tokens[tokIdx + 1];
                          const trailingPunct = nextTok?.kind === 'punct' ? nextTok.text.trim() : '';
                          const clean = tok.cleanWord ?? tok.text.toLowerCase();
                          const isSelected = selectedWord === clean;
                          return (
                            <span
                              key={tokIdx}
                              className="mr-0.5 inline-flex items-baseline whitespace-nowrap"
                            >
                              <button
                                type="button"
                                onClick={() => handleTapWord(clean)}
                                className={cn(
                                  'inline-flex min-h-11 min-w-10 items-center justify-center rounded-xl px-1.5 py-0.5 transition-[background-color,transform,box-shadow] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                                  tok.matchedRime
                                    ? 'bg-coral-soft/75 text-coral-ink font-extrabold hover:bg-coral-soft'
                                    : 'hover:bg-honey-soft/75',
                                  isSelected && 'ring-2 ring-ocean/60 bg-ocean-soft/70'
                                )}
                              >
                                {tok.text}
                              </button>
                              {trailingPunct ? (
                                <span className="-ml-0.5 select-none text-muted-foreground">
                                  {trailingPunct}
                                </span>
                              ) : null}
                            </span>
                          );
                        })}
                      </p>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Warm "Lời dặn bé ngoan" Takeaway Banner */}
        <div className="mt-5 flex items-start gap-3 rounded-[20px] border border-honey/45 bg-honey-soft/65 p-4">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-honey text-foreground shadow-craft-sm">
            <Heart className="h-5 w-5 fill-current" />
          </div>
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-wider text-honey-ink">
              Lời dặn bé ngoan
            </p>
            <p className="mt-0.5 font-display text-base font-bold leading-relaxed text-foreground">
              {lesson.takeaway}
            </p>
          </div>
        </div>
      </Card>

      {/* Interactive "Bé Chọn Việc Ngoan" Scenario Mini-Game */}
      <Card className="rounded-[28px] border border-border/80 bg-card p-5 shadow-craft-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-display text-xs font-extrabold uppercase tracking-wider text-bamboo-ink">
              Trò chơi tình huống
            </span>
            <h3 className="mt-0.5 font-display text-xl font-extrabold text-foreground">
              Bé chọn việc ngoan hay việc cần tránh?
            </h3>
          </div>
          <Badge variant={solvedCount === lesson.scenarios.length ? 'bamboo' : 'honey'}>
            {solvedCount}/{lesson.scenarios.length} việc ngoan
          </Badge>
        </div>

        <div className="mt-4 space-y-3.5">
          {lesson.scenarios.map((sc) => {
            const ans = answers[sc.id];
            return (
              <div
                key={sc.id}
                className={cn(
                  'rounded-[20px] border p-4 transition-colors',
                  ans?.correct
                    ? 'border-bamboo/45 bg-bamboo-soft/35'
                    : 'border-border/75 bg-background/80'
                )}
              >
                <p className="font-display text-base font-bold leading-relaxed text-foreground sm:text-lg">
                  {sc.situation}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:max-w-md">
                  <button
                    type="button"
                    onClick={() => handlePickScenario(sc, true)}
                    className={cn(
                      'tile-tactile inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 font-display text-sm font-extrabold cursor-pointer',
                      ans?.picked === true
                        ? ans.correct
                          ? 'tile-bamboo-solid'
                          : 'tile-honey-solid'
                        : 'border border-bamboo/35 bg-bamboo-soft/65 text-bamboo-ink hover:bg-bamboo-soft'
                    )}
                  >
                    <ThumbsUp className="h-4 w-4 shrink-0" />
                    <span>Việc nên làm</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePickScenario(sc, false)}
                    className={cn(
                      'tile-tactile inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-4 font-display text-sm font-extrabold cursor-pointer',
                      ans?.picked === false
                        ? ans.correct
                          ? 'tile-coral-solid'
                          : 'tile-honey-solid'
                        : 'border border-coral/35 bg-coral-soft/65 text-coral-ink hover:bg-coral-soft'
                    )}
                  >
                    <ThumbsDown className="h-4 w-4 shrink-0" />
                    <span>Việc cần tránh</span>
                  </button>
                </div>

                {ans ? (
                  <div
                    role="status"
                    className={cn(
                      'mt-3 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold',
                      ans.correct
                        ? 'bg-bamboo-soft text-bamboo-ink'
                        : 'bg-honey-soft text-honey-ink'
                    )}
                  >
                    {ans.correct ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {ans.correct
                        ? sc.feedback
                        : 'Gần đúng rồi nè! Bé suy nghĩ lại một chút rồi thử chọn lại nha!'}
                    </span>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
