import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import { poemClips, type Poem, type PoemInstrument } from '@vanvui/phonics-engine';
import { Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PoemPicture } from './PoemPicture';
import { useLineVoice } from './useLineVoice';

/** A long poem is drummed only this far: a small arm tires before the rhythm does. */
const MOST_LINES = 8;

const INSTRUMENTS: Record<PoemInstrument, { label: string; picture: string; struck: string; ring: string; said: string }> = {
  trong: { label: 'Gõ trống', picture: 'poem-drum', struck: 'border-coral bg-coral-soft', ring: 'border-coral', said: 'Tùng' },
  mo: { label: 'Gõ mõ', picture: 'poem-mo', struck: 'border-bamboo bg-bamboo-soft', ring: 'border-bamboo', said: 'cốc' },
  'thanh-la': { label: 'Gõ thanh la', picture: 'poem-thanh-la', struck: 'border-honey bg-honey-soft', ring: 'border-honey', said: 'keng' },
};
const ORDER: readonly PoemInstrument[] = ['trong', 'mo', 'thanh-la'];

/**
 * "Gõ nhịp": the teacher reads one line, the child answers it, one hit per beat, at any pace. The pictures
 * over the words say what to strike. Children of three have the drum alone; a wood block joins at four and a
 * gong at five. Another instrument than the next one still sounds, and the next one hops to call the hand.
 */
export function PoemBeat({ poem, onFinish }: { poem: Poem; onFinish: () => void }) {
  const { speaking, say } = useLineVoice();
  const clip = poemClips(poem)[0]!;
  const lines = poem.lines.slice(0, MOST_LINES);
  const kit = ORDER.filter((kind) => lines.some((line) => line.strokes.includes(kind)));
  const [at, setAt] = useState<number | null>(null);
  const [hits, setHits] = useState(0);
  const [strike, setStrike] = useState<{ kind: PoemInstrument; count: number; wrong: boolean } | null>(null);
  const kitRef = useRef<HTMLDivElement>(null);
  const finished = at !== null && at >= lines.length;
  const current = at === null || finished ? null : lines[at]!;
  const beaten = current !== null && hits >= current.beats.length;
  const wanted = current && !beaten ? current.strokes[hits]! : null;

  function open(line: number) {
    setAt(line);
    setHits(0);
    if (line >= lines.length) return onFinish();
    // Spoken over: the line waits to be drummed again instead of cutting in.
    void say(clip, line, line).then((heard) => heard || setHits(0));
  }

  useEffect(() => {
    if (at === null) return;
    // On a low screen the instruments would wait below the edge.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    kitRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [at]);

  // A child may drum along while the teacher still reads: the next line waits for both.
  useEffect(() => {
    if (!beaten || speaking || at === null) return;
    const turn = audioEngine.getVoiceTurn();
    // Something else was asked for meanwhile: this line waits to be drummed again.
    const timer = window.setTimeout(() => (turn === audioEngine.getVoiceTurn() ? open(at + 1) : setHits(0)), 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `open` is new on every render
  }, [beaten, speaking, at]);

  function hit(kind: PoemInstrument) {
    setStrike((last) => ({ kind, count: (last?.count ?? 0) + 1, wrong: wanted !== null && kind !== wanted }));
    audioEngine.playInstrument(kind, hits === 0 || beaten);
    if (kind === wanted) setHits(hits + 1);
  }

  let word = 0;
  const groups = current?.beats.map((size) => {
    const words = current.words.slice(word, word + size);
    word += size;
    return words;
  });

  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex min-h-[11.5rem] w-full flex-col items-center justify-center gap-4 short:min-h-32">
        {current && groups ? (
          <>
            <p className="flex flex-wrap justify-center gap-x-1.5 gap-y-2 font-sans text-[1.2rem] leading-tight sm:gap-x-3 sm:text-[1.8rem] short:gap-x-1.5 short:text-[1.2rem]" lang="vi">
              {groups.map((words, beat) => {
                const { label, picture, struck } = INSTRUMENTS[current.strokes[beat]!];
                return (
                  <span
                    key={beat}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-2xl border-2 px-2 pb-2 pt-1.5 sm:px-3 short:px-2 short:pb-1 transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-out-quart)]',
                      beat < hits ? cn('-translate-y-1', struck) : beat === hits && !speaking ? 'border-honey bg-honey/45' : 'border-dashed border-border bg-card'
                    )}
                  >
                    {/* The drum is painted smaller on its paper than the other two. */}
                    <PoemPicture name={picture} className={cn('h-13 w-13 sm:h-20 sm:w-20 short:h-10 short:w-10', current.strokes[beat] === 'trong' && 'scale-140')} />
                    {kit.length > 1 ? <span className="sr-only">{label}: </span> : null}
                    {words.map((w) => w.text).join(' ')}
                  </span>
                );
              })}
            </p>
            <p className="font-display text-base font-bold text-muted-foreground" aria-live="polite">
              {speaking ? 'Nghe cô đọc nhé…' : kit.length === 1 ? `Đến lượt con: gõ ${current.beats.length} tiếng trống!` : 'Đến lượt con: gõ theo hình nhé!'}
            </p>
          </>
        ) : finished ? (
          <>
            <p className="font-display text-xl font-extrabold text-foreground sm:text-2xl">
              {kit.map((kind) => INSTRUMENTS[kind].said).join(', ')}! Con gõ hết bài rồi.
            </p>
            <Button size="lg" variant="secondary" onClick={() => open(0)}>
              <RotateCcw className="h-5 w-5" />
              Gõ lại từ đầu
            </Button>
          </>
        ) : (
          <>
            <p className="max-w-sm font-display text-lg font-bold text-foreground">Cô đọc một câu, con gõ theo nhịp câu ấy.</p>
            <Button size="kid" onClick={() => open(0)}>
              <Play className="h-6 w-6 fill-current" />
              Bắt đầu
            </Button>
          </>
        )}
      </div>

      <div ref={kitRef} className="flex w-full scroll-mb-6 items-end justify-center gap-1 sm:gap-3 short:scroll-mb-3">
        {kit.map((kind) => {
          const { label, picture, ring } = INSTRUMENTS[kind];
          const struck = strike?.kind === kind ? strike.count : 0;
          const missed = strike !== null && strike.wrong && kind === wanted;
          return (
            <button
              key={kind}
              type="button"
              onPointerDown={(event) => {
                event.preventDefault();
                hit(kind);
              }}
              // A click without a pointer: the keyboard, a switch or a screen reader.
              onClick={(event) => {
                if (event.detail === 0) hit(kind);
              }}
              aria-label={label}
              data-testid={`strike-${kind}`}
              className={cn(
                'relative aspect-square touch-manipulation select-none rounded-full cursor-pointer',
                kit.length === 1 ? 'w-[min(74vw,23rem)] short:w-40' : kind === 'trong' ? 'w-[min(40%,16rem)] short:w-32' : 'w-[min(29%,11.5rem)] short:w-24'
              )}
            >
              {/* The next one to strike: a soft pool of light under it. */}
              {kit.length > 1 && kind === wanted && !speaking ? <span aria-hidden="true" className="absolute inset-[2%] rounded-full bg-honey/45" /> : null}
              {struck > 0 ? (
                <span
                  key={`ring-${struck}`}
                  aria-hidden="true"
                  className={cn('absolute inset-[8%] rounded-full border-[6px] opacity-0 motion-safe:animate-[vv-drum-ring_520ms_var(--ease-out-quart)]', ring)}
                />
              ) : null}
              <PoemPicture
                key={missed ? `call-${strike.count}` : `rest-${struck}`}
                name={picture}
                className={cn(
                  'relative h-full w-full',
                  kind === 'trong' && 'scale-115',
                  missed ? 'motion-safe:animate-[vv-line-hop_360ms_ease-in-out_2]' : struck > 0 && 'animate-[vv-drum-hit_240ms_var(--ease-out-quart)]'
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
