import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import type { SpellingDrillItem, SpellingDrillSet } from '@vanvui/phonics-engine';
import { CheckCircle2, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface SpellingDrillCardProps {
  drill: SpellingDrillSet;
}

/**
 * Deep UI Module: Interactive Weekly "Tập chép – Chính tả" Fill-in-the-Blank Game
 * Adapted directly from SGK Tiếng Việt 1 · Tập Hai (1996, Tuần 27–33, tr. 96–137).
 */
export function SpellingDrillCard({ drill }: SpellingDrillCardProps) {
  const [solved, setSolved] = useState<Record<string, { choice: string; correct: boolean; explanation: string }>>({});

  useEffect(() => {
    setSolved({});
  }, [drill.id]);

  const correctCount = drill.items.filter((item) => solved[item.id]?.correct).length;
  const allDone = correctCount === drill.items.length;

  function handlePick(item: SpellingDrillItem, choice: string) {
    const isCorrect = choice === item.answer;
    if (isCorrect) {
      audioEngine.playCelebrationChime();
      void audioEngine.playPraise('correct', { delayMs: 260 });
    } else {
      audioEngine.playGentleBoing();
      void audioEngine.playPraise('retry', { delayMs: 240 });
    }
    setSolved((prev) => ({
      ...prev,
      [item.id]: {
        choice,
        correct: isCorrect,
        explanation: isCorrect
          ? item.explanation
          : `Thử lại nhé! Nếu điền "${choice}" thì chưa khớp nghĩa "${item.fullWord}" đâu bé ơi.`,
      },
    }));
  }

  return (
    <Card className="overflow-hidden border border-border/80 bg-card p-5 shadow-craft-md sm:p-7">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="ocean">Tuần {drill.week}</Badge>
            <span className="text-xs font-bold text-muted-foreground">{drill.sgkSource}</span>
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
            {drill.title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{drill.ruleHint}</p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-extrabold tabular-nums',
              allDone ? 'bg-bamboo-soft text-bamboo-ink' : 'bg-honey-soft text-honey-ink'
            )}
          >
            {allDone ? (
              <CheckCircle2 className="h-4 w-4 text-bamboo" />
            ) : (
              <Sparkles className="h-4 w-4 text-coral" />
            )}
            <span>
              Đúng {correctCount}/{drill.items.length} câu
            </span>
          </span>
          {Object.keys(solved).length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSolved({})}
              aria-label="Làm lại bài chính tả"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Làm lại</span>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {drill.items.map((item, idx) => {
          const state = solved[item.id];
          const isRight = state?.correct;

          return (
            <div
              key={item.id}
              className={cn(
                'rounded-2xl border p-4 transition-colors',
                isRight
                  ? 'border-bamboo/45 bg-bamboo-soft/35'
                  : 'border-border/80 bg-background/80'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-foreground">
                  <span className="mr-1.5 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-ocean-soft font-display text-xs font-extrabold text-ocean-ink">
                    {idx + 1}
                  </span>
                  {item.prompt}
                </p>
                <button
                  type="button"
                  onClick={() => void audioEngine.speakVietnamese(item.fullWord)}
                  aria-label={`Nghe đọc ${item.fullWord}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-coral shadow-craft-sm hover:bg-honey-soft cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 rounded-xl bg-card px-4 py-3 text-center shadow-craft-sm">
                <p className="font-display text-2xl font-extrabold tracking-wide text-foreground">
                  {isRight ? (
                    <span className="text-bamboo-ink">{item.fullWord}</span>
                  ) : (
                    item.blankWord
                  )}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {item.choices.map((choice) => {
                  const chosenRight = isRight && choice === item.answer;
                  const chosenWrong = state && !state.correct && state.choice === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => handlePick(item, choice)}
                      className={cn(
                        'tile-tactile min-h-12 flex-1 rounded-2xl px-4 py-2 font-display text-lg font-extrabold cursor-pointer',
                        chosenRight
                          ? 'tile-bamboo-solid'
                          : chosenWrong
                            ? 'tile-coral-solid'
                            : 'tile-honey'
                      )}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>

              {state ? (
                <p
                  role="status"
                  className={cn(
                    'mt-2.5 text-xs font-semibold leading-relaxed',
                    state.correct ? 'text-bamboo-ink' : 'text-coral-ink'
                  )}
                >
                  {state.explanation}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
