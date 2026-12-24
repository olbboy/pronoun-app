import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import { poemClips, type Poem } from '@vanvui/phonics-engine';
import { Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLineVoice } from './useLineVoice';

/** A long poem is drummed only this far: a small arm tires before the rhythm does. */
const MOST_LINES = 8;

/**
 * "Gõ nhịp": the teacher reads one line, the child answers on the drum, one hit per beat. There is no
 * wrong moment to hit. The next line comes when all the beats of this one have been struck.
 */
export function PoemBeat({ poem, onFinish }: { poem: Poem; onFinish: () => void }) {
  const { speaking, say } = useLineVoice();
  const clip = poemClips(poem)[0]!;
  const lines = poem.lines.slice(0, MOST_LINES);
  const [at, setAt] = useState<number | null>(null);
  const [hits, setHits] = useState(0);
  const [strike, setStrike] = useState(0);
  const finished = at !== null && at >= lines.length;
  const current = at === null || finished ? null : lines[at]!;
  const beaten = current !== null && hits >= current.beats.length;

  function open(line: number) {
    setAt(line);
    setHits(0);
    if (line >= lines.length) return onFinish();
    // Spoken over: the line waits to be drummed again instead of cutting in.
    void say(clip, line, line).then((heard) => heard || setHits(0));
  }

  // A child may drum along while the teacher still reads: the next line waits for both.
  useEffect(() => {
    if (!beaten || speaking || at === null) return;
    const timer = window.setTimeout(() => open(at + 1), 650);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `open` is new on every render
  }, [beaten, speaking, at]);

  function hitDrum() {
    setStrike((n) => n + 1);
    audioEngine.playDrum(hits === 0 || beaten);
    if (current && !beaten) setHits(hits + 1);
  }

  let word = 0;
  const groups = current?.beats.map((size) => {
    const words = current.words.slice(word, word + size);
    word += size;
    return words;
  });

  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex min-h-[9.5rem] w-full flex-col items-center justify-center gap-4">
        {current && groups ? (
          <>
            <p className="flex flex-wrap justify-center gap-x-3 gap-y-2.5 font-sans text-[1.5rem] leading-tight sm:text-[1.9rem]" lang="vi">
              {groups.map((words, beat) => (
                <span
                  key={beat}
                  className={cn(
                    'rounded-2xl border-2 px-3 py-2 transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-out-quart)]',
                    beat < hits ? '-translate-y-0.5 border-coral bg-coral-soft' : 'border-dashed border-border bg-card'
                  )}
                >
                  {words.map((w) => w.text).join(' ')}
                </span>
              ))}
            </p>
            <p className="font-display text-base font-bold text-muted-foreground" aria-live="polite">
              {speaking ? 'Nghe cô đọc nhé…' : `Đến lượt con: gõ ${current.beats.length} tiếng trống!`}
            </p>
          </>
        ) : finished ? (
          <>
            <p className="font-display text-xl font-extrabold text-foreground sm:text-2xl">Tùng tùng! Con gõ hết bài rồi.</p>
            <Button size="lg" variant="secondary" onClick={() => open(0)}>
              <RotateCcw className="h-5 w-5" />
              Gõ lại từ đầu
            </Button>
          </>
        ) : (
          <>
            <p className="max-w-sm font-display text-lg font-bold text-foreground">Cô đọc một câu, con gõ trống theo nhịp câu ấy.</p>
            <Button size="kid" onClick={() => open(0)}>
              <Play className="h-6 w-6 fill-current" />
              Bắt đầu
            </Button>
          </>
        )}
      </div>

      <button
        type="button"
        onPointerDown={(event) => {
          event.preventDefault();
          hitDrum();
        }}
        // A click without a pointer: the keyboard, a switch or a screen reader.
        onClick={(event) => {
          if (event.detail === 0) hitDrum();
        }}
        aria-label="Gõ trống"
        className="relative -mt-1 aspect-square w-[min(74vw,20rem)] touch-manipulation select-none rounded-full cursor-pointer short:w-40"
      >
        {strike > 0 ? (
          <span
            key={`ring-${strike}`}
            aria-hidden="true"
            className="absolute inset-[8%] rounded-full border-[6px] border-coral opacity-0 motion-safe:animate-[vv-drum-ring_520ms_var(--ease-out-quart)]"
          />
        ) : null}
        <img
          key={`drum-${strike}`}
          src="/illustrations/poem-drum.webp"
          alt=""
          draggable={false}
          className={cn('relative h-full w-full scale-130 object-contain brightness-[1.16] mix-blend-multiply', strike > 0 && 'animate-[vv-drum-hit_240ms_var(--ease-out-quart)]')}
        />
      </button>

      <div className="mt-3 flex items-center gap-2.5" aria-hidden="true">
        {(current?.beats ?? lines[0]!.beats).map((_, beat) => (
          <span
            key={beat}
            className={cn(
              'h-5 w-5 rounded-full border-2 transition-[background-color,border-color,transform] duration-200',
              beat < hits ? 'scale-110 border-coral bg-coral' : 'border-border bg-card'
            )}
          />
        ))}
      </div>
    </div>
  );
}
