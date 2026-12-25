import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { haptics } from '@/lib/platform';
import { cn } from '@/lib/utils';
import { poemClips, type Poem } from '@vanvui/phonics-engine';
import { Check, Play, Pointer, RotateCcw, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BreathLine } from './BreathLine';
import { PoemPicture } from './PoemPicture';
import { useLineVoice } from './useLineVoice';

/**
 * "Nhớ thơ": a tiếng hides. The teacher reads up to it and then says every choice aloud, so a child who
 * cannot read yet still answers, by ear: the hidden tiếng rhymes with the one glowing before it. Each poem
 * has its own hiding place, a lotus leaf in the pond or a cloud in the sky, which moves aside when it is found.
 */
export function PoemRecall({ poem, onFinish }: { poem: Poem; onFinish: (aloud?: boolean) => void }) {
  const { cursor, speaking, say } = useLineVoice();
  const clips = poemClips(poem);
  const [at, setAt] = useState<number | null>(null);
  const [found, setFound] = useState(false);
  const [missed, setMissed] = useState<string | null>(null);
  /** The choice that has been listened to and waits for a second touch. */
  const [picked, setPicked] = useState<number | null>(null);
  const againTimer = useRef(0);
  const openRef = useRef(true);
  /** Set while the last tiếng is found but its verse is still being read. */
  const owed = useRef<(() => void) | null>(null);
  const optionsRef = useRef<HTMLDivElement>(null);
  const gap = at === null ? undefined : poem.gaps[at];
  const finished = at !== null && !gap;
  const hideout = `poem-hide-${poem.hideout}`;

  useEffect(() => {
    openRef.current = true;
    return () => {
      openRef.current = false;
      window.clearTimeout(againTimer.current);
      // The last tiếng was found, so the bow is earned; only the sounds make way.
      owed.current?.();
    };
  }, []);

  useEffect(() => {
    // On a low screen the choices would wait below the edge.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    optionsRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [at]);

  function ask(index: number, aloud = true) {
    setAt(index);
    setFound(false);
    setMissed(null);
    setPicked(null);
    if (index >= poem.gaps.length) onFinish();
    else if (aloud) void say(clips[index + 1]!);
  }

  /**
   * The first touch of a choice says it and lifts it; touching the lifted one is the answer. A child who
   * cannot read may listen to all of them before choosing.
   */
  function touch(index: number) {
    if (!gap || at === null || found) return;
    if (picked === index) return void choose(gap.options[index]!);
    window.clearTimeout(againTimer.current);
    setPicked(index);
    setMissed(null);
    void say(clips[at + 1]!, index + 1, index + 1);
  }

  async function choose(option: string) {
    if (!gap || at === null || found) return;
    window.clearTimeout(againTimer.current);
    if (option !== gap.answer) {
      setMissed(option);
      setPicked(null);
      audioEngine.playGentleBoing();
      const turn = audioEngine.getVoiceTurn();
      againTimer.current = window.setTimeout(() => {
        // Not over something the child or a parent has asked to hear meanwhile.
        if (turn === audioEngine.getVoiceTurn()) void say(clips[at + 1]!);
      }, 420);
      return;
    }
    setFound(true);
    if (at === poem.gaps.length - 1) owed.current = () => onFinish(false);
    setMissed(null);
    haptics.success();
    audioEngine.playSparklePop();
    const turn = audioEngine.getVoiceTurn();
    await new Promise((resolve) => window.setTimeout(resolve, 380));
    if (!openRef.current) return;
    // Spoken over by a part for parents: go on quietly, the child asks for the question when ready.
    const heard = turn === audioEngine.getVoiceTurn() && (await say(clips[0]!, gap.echo.line, gap.line));
    if (!openRef.current) return;
    owed.current = null;
    ask(at + 1, heard);
  }

  if (!gap) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-5 text-center">
        <div className="flex items-end gap-1" aria-hidden="true">
          <img src={`/illustrations/${finished ? 'mascot-ga-vui' : 'mascot-ga-nghe'}.webp`} alt="" className="h-36 w-36 object-contain brightness-110 mix-blend-multiply" />
          {finished ? null : (
            <PoemPicture name={hideout} className="h-36 w-36 origin-bottom motion-safe:animate-[vv-hide-peek_1.8s_ease-in-out_infinite]" />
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
        <Button size="lg" variant="secondary" className="border-ocean/40 bg-ocean-soft text-ocean-ink" onClick={() => void say(clips[at! + 1]!)} disabled={found}>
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
                          'relative inline-flex min-h-[2.4em] min-w-[3.8em] items-center justify-center rounded-2xl border-[3px] px-2 leading-[1.4] transition-[background-color,border-color] duration-200',
                          found ? 'border-bamboo bg-bamboo-soft font-bold text-bamboo-ink' : 'border-dashed border-bamboo/70 bg-card'
                        )}
                      >
                        {found ? word.text : <span className="sr-only">tiếng đang trốn</span>}
                        <PoemPicture
                          name={hideout}
                          className={cn(
                            'pointer-events-none absolute -bottom-[0.15em] left-1/2 h-[2.8em] w-[2.8em] max-w-none -translate-x-1/2 origin-bottom',
                            found ? 'opacity-0 motion-safe:animate-[vv-hide-leave_420ms_var(--ease-out-quart)]' : 'motion-safe:animate-[vv-hide-peek_1.8s_ease-in-out_infinite]'
                          )}
                        />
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

      <div ref={optionsRef} className={cn('mt-6 grid scroll-mb-4 gap-3', gap.options.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
        {gap.options.map((option, i) => (
          <button
            key={`${at}-${option}`}
            type="button"
            disabled={found}
            onClick={() => touch(i)}
            aria-label={picked === i ? `Chọn tiếng ${option}` : `Nghe tiếng ${option}`}
            data-testid={`choice-${i}`}
            className={cn(
              'tile-tactile flex w-full flex-col items-center gap-1.5 rounded-3xl px-1 pb-3 pt-3 font-sans text-[1.8rem] font-bold leading-tight cursor-pointer disabled:cursor-default sm:pb-4 sm:pt-4 sm:text-[2.3rem] short:gap-0.5 short:py-1.5',
              found && option === gap.answer ? 'tile-bamboo-solid' : picked === i ? 'tile-honey -translate-y-1.5 motion-safe:scale-105' : 'tile-ocean',
              found && option !== gap.answer && 'opacity-35',
              missed === option && 'animate-wiggle'
            )}
          >
            {/* A speaker says "listen to me"; once heard, a hand says "touch again". The tick is kept for the answer. */}
            <span
              className={cn(
                'grid h-13 w-13 place-items-center rounded-full transition-[background-color,color] duration-150 ease-[var(--ease-ui)] sm:h-16 sm:w-16 short:h-10 short:w-10',
                found && option === gap.answer
                  ? 'bg-white text-bamboo-ink'
                  : picked === i
                    ? 'bg-honey text-foreground'
                    : naming === i
                      ? 'bg-ocean text-white'
                      : 'bg-card text-ocean-ink'
              )}
              aria-hidden="true"
            >
              {found && option === gap.answer ? (
                <Check className="h-7 w-7 short:h-5 short:w-5" strokeWidth={3.4} />
              ) : picked === i ? (
                <Pointer className="h-7 w-7 short:h-5 short:w-5" strokeWidth={2.6} />
              ) : (
                <Volume2 className="h-7 w-7 short:h-5 short:w-5" strokeWidth={2.6} />
              )}
            </span>
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
