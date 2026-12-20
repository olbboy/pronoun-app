import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import { findWordItem, getSpellAudioKeyForWord, type BlendResult } from '@vanvui/phonics-engine';
import { Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { IllustrationFrame } from './IllustrationCard';

interface SyllableStageProps {
  onset: string | null;
  rime: string;
  result: BlendResult;
  showPhoneticHints?: boolean;
  compact?: boolean;
}

export function SyllableStage({
  onset,
  rime,
  result,
  showPhoneticHints = true,
  compact = false,
}: SyllableStageProps) {
  const [activeStepIdx, setActiveStepIdx] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);

  const wordItem = result.valid ? findWordItem(result.word) : undefined;

  useEffect(() => {
    setActiveStepIdx(-1);
    setIsPlaying(false);
  }, [onset, rime, result.valid ? result.word : 'invalid']);

  async function handleSpeakSlowly() {
    if (!result.valid || isPlaying) return;
    setIsPlaying(true);
    const { spelling, word } = result;
    const clipKey = getSpellAudioKeyForWord(word);

    // Synchronously start playback INSIDE tap gesture stack (zero await before el.play() on iPadOS Safari!)
    const totalSteps = spelling.steps.length;
    const clipDurSec = audioEngine.getClipDurationSync(clipKey);
    const playPromise = audioEngine.playClipOrSpeak(clipKey, spelling.ttsText);

    const targetMs = clipDurSec ? Math.max(900, clipDurSec * 1000 - 220) : Math.max(1600, totalSteps * 460);
    const stepMs = Math.max(300, Math.round(targetMs / Math.max(1, totalSteps)));
    const timerIds: number[] = [];

    spelling.steps.forEach((_, idx) => {
      const id = window.setTimeout(() => setActiveStepIdx(idx), idx * stepMs);
      timerIds.push(id);
    });

    try {
      await playPromise;
    } finally {
      timerIds.forEach((id) => window.clearTimeout(id));
      setActiveStepIdx(totalSteps - 1);
      window.setTimeout(() => {
        setActiveStepIdx(-1);
        setIsPlaying(false);
      }, 450);
    }
  }

  return (
    <div
      className={cn(
        'rounded-[28px] bg-card shadow-craft-md border border-border/75',
        compact ? 'p-4 sm:p-5' : 'p-4 sm:p-6'
      )}
    >
      {/* Montessori wooden blending rail (stays balanced on a single row on 375px/390px mobile — zero orphan `=`!) */}
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <div className="flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2.5 sm:justify-start">
          <div className="flex min-h-[54px] min-w-[50px] items-center justify-center rounded-2xl bg-ocean-soft px-2.5 font-display text-xl font-bold text-ocean-ink sm:min-h-[60px] sm:min-w-[64px] sm:px-3.5 sm:text-2xl">
            {result.valid && result.autoFixed ? result.autoFixed.fixedOnset : onset || '—'}
          </div>
          <span className="font-display text-xl font-bold text-muted-foreground sm:text-2xl" aria-hidden="true">
            +
          </span>
          <div className="flex min-h-[54px] min-w-[52px] items-center justify-center rounded-2xl bg-coral-soft px-2.5 font-display text-xl font-bold text-coral-ink sm:min-h-[60px] sm:min-w-[68px] sm:px-3.5 sm:text-2xl">
            {rime}
          </div>
          <span className="font-display text-xl font-bold text-muted-foreground sm:text-2xl" aria-hidden="true">
            =
          </span>
          <div
            className={cn(
              'flex min-h-[62px] min-w-[92px] items-center justify-center rounded-[20px] px-3.5 font-display font-extrabold tracking-wide transition-transform duration-150 ease-[var(--ease-ui)] sm:min-h-[72px] sm:min-w-[116px] sm:rounded-3xl sm:px-5',
              compact ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-6xl',
              result.valid
                ? 'bg-honey-soft text-foreground ring-2 ring-honey/45'
                : 'bg-muted text-muted-foreground'
            )}
          >
            <span className="leading-[1.28]">{result.valid ? result.word : '?'}</span>
          </div>
        </div>

        <div className="flex w-full items-center justify-center gap-3 sm:w-auto sm:justify-end">
          {wordItem?.illustrationKey && !compact ? (
            <IllustrationFrame
              illustrationKey={wordItem.illustrationKey}
              alt={wordItem.meaning}
              className="h-16 w-16 shrink-0 rounded-2xl sm:h-20 sm:w-20"
            />
          ) : null}

          <Button
            type="button"
            variant="bamboo"
            size={compact ? 'default' : 'lg'}
            disabled={!result.valid}
            onClick={handleSpeakSlowly}
            aria-label={result.valid ? `Nghe đánh vần tiếng ${result.word}` : 'Chưa ghép được tiếng'}
            className="min-h-14 flex-1 ps-5 pe-6 sm:flex-initial"
          >
            <Volume2 className={cn('h-5 w-5', isPlaying && 'animate-pulse')} />
            <span>Nghe đánh vần</span>
          </Button>
        </div>
      </div>

      {/* Synchronized Karaoke Step Pills */}
      {result.valid && showPhoneticHints ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-muted/65 p-3.5 sm:justify-start">
          {result.spelling.steps.map((step, idx) => {
            const isActive = activeStepIdx === idx;
            const pillColor =
              step.role === 'consonant' || step.role === 'digraph'
                ? 'bg-ocean-soft text-ocean-ink'
                : step.role === 'vowel'
                  ? 'bg-coral-soft text-coral-ink'
                  : step.role === 'tone'
                    ? 'bg-honey-soft text-honey-ink'
                    : 'bg-bamboo-soft text-bamboo-ink font-extrabold';
            return (
              <span
                key={`${step.kind}-${idx}-${step.text}`}
                className={cn(
                  'inline-flex items-center rounded-xl px-3 py-1.5 font-display text-base font-bold transition-[transform,box-shadow] duration-150',
                  pillColor,
                  isActive && 'scale-110 ring-2 ring-foreground/30 shadow-craft-sm'
                )}
              >
                {step.text}
              </span>
            );
          })}
        </div>
      ) : null}

      {/* Word contextual meaning card if matched in curriculum */}
      {wordItem && !compact ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="bamboo">{wordItem.category}</Badge>
          <span className="font-semibold text-foreground">{wordItem.sentence}</span>
        </div>
      ) : null}

      {/* Magic Orthography Transformation Explanation (c/k/q, g/gh, ng/ngh) */}
      {result.valid && result.autoFixed ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-honey/40 bg-honey-soft/80 px-4 py-3 text-sm text-honey-ink"
        >
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-coral" />
          <div>
            <p className="font-display font-bold text-foreground">
              Phép màu chính tả: {result.autoFixed.originalOnset} → {result.autoFixed.fixedOnset}
            </p>
            <p className="mt-0.5 leading-relaxed">{result.autoFixed.kidExplanation}</p>
          </div>
        </div>
      ) : null}

      {/* Friendly Montessori hint when checked rime gets invalid tone */}
      {!result.valid ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-coral/30 bg-coral-soft/75 px-4 py-3 text-sm text-coral-ink"
        >
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="font-semibold leading-relaxed">{result.kidHint}</p>
        </div>
      ) : null}
    </div>
  );
}
