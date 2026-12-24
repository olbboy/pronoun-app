import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { haptics } from '@/lib/platform';
import { cn } from '@/lib/utils';
import { poemClips, type Poem } from '@vanvui/phonics-engine';
import { Play, RotateCcw, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BreathLine } from './BreathLine';
import { useLineVoice } from './useLineVoice';

/**
 * "Nhớ thơ": a tiếng hides. The teacher reads up to it and then says every choice aloud, so a child who
 * cannot read yet still answers, by ear: the hidden tiếng rhymes with the one glowing before it.
 */
export function PoemRecall({ poem, launched, onFinish }: { poem: Poem; launched: boolean; onFinish: () => void }) {
  const { cursor, speaking, say } = useLineVoice();
  const clips = poemClips(poem);
  const [at, setAt] = useState<number | null>(null);
  const [found, setFound] = useState(false);
  const [missed, setMissed] = useState<string | null>(null);
  const againTimer = useRef(0);
  const openRef = useRef(true);
  const gap = at === null ? undefined : poem.gaps[at];
  const finished = at !== null && !gap;

  useEffect(() => {
    openRef.current = true;
    return () => {
      openRef.current = false;
      window.clearTimeout(againTimer.current);
    };
  }, []);

  function ask(index: number, aloud = true) {
    setAt(index);
    setFound(false);
    setMissed(null);
    if (index >= poem.gaps.length) onFinish();
    else if (aloud) void say(clips[index + 1]!);
  }

  async function choose(option: string) {
    if (!gap || at === null || found) return;
    window.clearTimeout(againTimer.current);
    if (option !== gap.answer) {
      setMissed(option);
      audioEngine.playGentleBoing();
      againTimer.current = window.setTimeout(() => void say(clips[at + 1]!), 420);
      return;
    }
    setFound(true);
    setMissed(null);
    haptics.success();
    audioEngine.playSparklePop();
    await new Promise((resolve) => window.setTimeout(resolve, 380));
    if (!openRef.current) return;
    // Spoken over by a part for parents: go on quietly, the child asks for the question when ready.
    const heard = await say(clips[0]!, gap.echo.line, gap.line);
    if (openRef.current) ask(at + 1, heard);
  }

  if (!gap) {
    return (
      <div className={cn('flex flex-col items-center justify-center gap-5 text-center', !launched && 'min-h-64')}>
        {/* The kite and the chick already cheer above; a second chick would only pull the eye away. */}
        <div className={cn('flex items-center gap-3', launched && 'hidden')} aria-hidden="true">
          <img src={`/illustrations/${finished ? 'mascot-ga-vui' : 'mascot-ga-nghe'}.webp`} alt="" className="h-36 w-36 object-contain brightness-110 mix-blend-multiply" />
          {finished ? null : (
            <span className="grid h-20 w-24 place-items-center rounded-2xl border-[3px] border-dashed border-bamboo font-display text-4xl font-extrabold text-bamboo-ink motion-safe:animate-pulse">
              ?
            </span>
          )}
        </div>
        <p className="max-w-sm font-display text-xl font-extrabold text-foreground sm:text-2xl">
          {finished ? 'Con nhớ hết những tiếng đi trốn rồi!' : 'Có tiếng đang trốn trong bài thơ. Con nghe rồi tìm nhé!'}
        </p>
        <Button size="kid" variant={finished ? 'secondary' : 'bamboo'} onClick={() => ask(0)}>
          {finished ? <RotateCcw className="h-6 w-6" /> : <Play className="h-6 w-6 fill-current" />}
          {finished ? 'Chơi lại' : 'Bắt đầu'}
        </Button>
      </div>
    );
  }

  const first = Math.max(0, Math.min(gap.echo.line, gap.line));
  // While the question is read, parts 1, 2, 3… are the choices in the order they are shown.
  const naming = !found && speaking && cursor && cursor.line > 0 ? cursor.line - 1 : null;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2" role="img" aria-label={`Tiếng thứ ${at! + 1} trên ${poem.gaps.length}`}>
          {poem.gaps.map((_, i) => (
            <span
              key={i}
              className={cn('h-3.5 rounded-full transition-[width,background-color] duration-300', i === at ? 'w-9 bg-bamboo' : i < at! ? 'w-3.5 bg-bamboo' : 'w-3.5 bg-border')}
            />
          ))}
        </div>
        <Button size="lg" variant="secondary" onClick={() => void say(clips[at! + 1]!)} disabled={found}>
          <Volume2 className="h-5 w-5" />
          Nghe lại
        </Button>
      </div>

      <div className="mt-5 space-y-1 font-sans text-[1.5rem] leading-[1.7] sm:text-[1.9rem]" lang="vi">
        {poem.lines.slice(first, gap.line + 1).map((line, offset) => {
          const index = first + offset;
          return (
            <p key={index} className="flex flex-wrap items-center gap-x-[0.32em] pl-[1.1em]">
              <BreathLine line={line}>
                {(word, w) => {
                  if (index === gap.line && w === gap.word) {
                    return (
                      <span
                        key={w}
                        className={cn(
                          'inline-flex min-w-[3.2em] items-center justify-center rounded-2xl border-[3px] px-2 leading-[1.4] transition-[background-color,border-color] duration-200',
                          found ? 'border-bamboo bg-bamboo-soft font-bold text-bamboo-ink' : 'border-dashed border-bamboo/70 bg-card'
                        )}
                      >
                        {found ? word.text : (
                          <>
                            <span aria-hidden="true">?</span>
                            <span className="sr-only">tiếng đang trốn</span>
                          </>
                        )}
                      </span>
                    );
                  }
                  const isEcho = index === gap.echo.line && w === gap.echo.word;
                  return (
                    <span key={w} className={cn(isEcho && 'rounded-xl bg-honey/55 px-1.5 font-bold')}>
                      {word.text}
                    </span>
                  );
                }}
              </BreathLine>
            </p>
          );
        })}
      </div>

      <div className={cn('mt-6 grid gap-3', gap.options.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
        {gap.options.map((option, i) => (
          <button
            key={`${at}-${option}`}
            type="button"
            disabled={found}
            onClick={() => void choose(option)}
            className={cn(
              'tile-tactile relative min-h-24 pt-4 rounded-3xl px-2 font-sans text-[1.7rem] font-bold cursor-pointer disabled:cursor-default sm:min-h-28 sm:text-[2.2rem] short:min-h-16',
              found && option === gap.answer ? 'tile-bamboo-solid' : 'tile-ocean',
              // The teacher says this choice now: a voice on the tile, not a tick on the answer.
              naming === i && 'scale-106',
              found && option !== gap.answer && 'opacity-35',
              missed === option && 'animate-wiggle'
            )}
          >
            <Volume2
              className={cn(
                'absolute left-1/2 -translate-x-1/2',
                naming === i ? 'top-1 h-8 w-8 rounded-full bg-ocean p-1.5 text-white' : 'top-2 h-5 w-5 opacity-45'
              )}
              strokeWidth={2.6}
              aria-hidden="true"
            />
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
