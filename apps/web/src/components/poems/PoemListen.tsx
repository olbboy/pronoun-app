import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import { poemClips, type Poem } from '@vanvui/phonics-engine';
import { Play, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { BreathLine } from './BreathLine';
import { PoemPicture } from './PoemPicture';
import { useLineVoice } from './useLineVoice';

interface PoemWayProps {
  poem: Poem;
  onFinish: () => void;
  /** 0 to 1 while the voice reads, null when it is quiet. */
  onProgress: (progress: number | null) => void;
}

/** "Nghe": the teacher reads, each tiếng lights up in turn. Touch a line to hear only that line. */
export function PoemListen({ poem, onFinish, onProgress }: PoemWayProps) {
  const { cursor, speaking, say, stop } = useLineVoice();
  const clip = poemClips(poem)[0]!;
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const line = cursor?.line ?? null;
  const cardRef = useRef<HTMLDivElement>(null);
  /** The number of the recital being read, 0 when it is one line or silence. The page follows only a recital. */
  const reciting = useRef(0);
  const recitals = useRef(0);

  useEffect(() => {
    onProgress(line === null ? null : line / Math.max(1, poem.lines.length - 1));
    if (line === null || !reciting.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reduced ? 'auto' : 'smooth';
    // In one column the card comes up whole for the first lines, so nothing above it is cut in half.
    const folded = window.matchMedia('(max-width: 47.99rem), (orientation: portrait)').matches;
    if (folded && line < 3) cardRef.current?.scrollIntoView({ block: 'start', behavior });
    else lineRefs.current[line]?.scrollIntoView({ block: 'nearest', behavior });
  }, [line, onProgress, poem.lines.length]);

  async function listen() {
    if (speaking) return stop();
    const mine = ++recitals.current;
    reciting.current = mine;
    const heard = await say(clip);
    if (reciting.current === mine) reciting.current = 0;
    if (!heard) return;
    onFinish();
    // Back to where the new bow is tied.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('way-nghe')?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  }

  return (
    <div ref={cardRef} className="scroll-mt-24 max-sm:scroll-mt-[5.75rem]">
      <Button size="kid" variant={speaking ? 'secondary' : 'ocean'} onClick={() => void listen()} className={cn('w-full text-2xl', speaking && 'border-ocean/40 bg-ocean-soft text-ocean-ink')}>
        {speaking ? <Square className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current" />}
        {speaking ? 'Dừng lại' : 'Nghe cô đọc'}
      </Button>

      <ol className="mt-4 sm:mt-5" lang="vi">
        {poem.lines.map((item, index) => (
          <li key={index}>
            <button
              type="button"
              ref={(node) => {
                lineRefs.current[index] = node;
              }}
              onClick={() => {
                reciting.current = 0;
                audioEngine.playWoodTap(420 + index * 14);
                void say(clip, index, index);
              }}
              aria-label={`Nghe câu: ${item.text}`}
              className={cn(
                'flex min-h-16 w-full scroll-my-28 items-center gap-3 rounded-2xl py-1 pl-2 pr-3 text-left font-sans text-[1.35rem] leading-[1.35] transition-[background-color,color] duration-200 ease-[var(--ease-ui)] cursor-pointer sm:text-[1.6rem]',
                line === index ? 'bg-honey-soft text-foreground' : 'text-foreground/85 [@media(hover:hover)]:hover:bg-muted/70',
                line !== null && line !== index && 'text-foreground/70'
              )}
            >
              {/* For a child who cannot read yet: this picture lights up and hops with the voice. */}
              <PoemPicture
                name={item.picture}
                className={cn('h-16 w-16 shrink-0 sm:h-20 sm:w-20 transition-transform duration-200 ease-[var(--ease-out-quart)]', line === index && 'scale-115 motion-safe:animate-[vv-line-hop_640ms_ease-in-out_infinite]')}
              />
              <span className="flex min-w-0 flex-wrap items-center gap-x-[0.32em] pl-[1.1em]">
              <BreathLine line={item}>
                {(word, w) => (
                  <span
                    key={w}
                    className={cn(
                      'rounded-lg transition-colors duration-150',
                      cursor?.line === index && cursor.word === w && 'bg-honey text-foreground shadow-[0_0_0_4px_var(--honey)]'
                    )}
                  >
                    {word.text}
                  </span>
                )}
              </BreathLine>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
