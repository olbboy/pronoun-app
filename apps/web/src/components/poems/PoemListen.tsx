import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import { poemClips, type Poem } from '@vanvui/phonics-engine';
import { Play, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { BreathLine } from './BreathLine';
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

  useEffect(() => {
    onProgress(line === null ? null : line / Math.max(1, poem.lines.length - 1));
    if (line === null) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    lineRefs.current[line]?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [line, onProgress, poem.lines.length]);

  async function listen() {
    if (speaking) return stop();
    if (await say(clip)) onFinish();
  }

  return (
    <div>
      <Button size="kid" variant={speaking ? 'secondary' : 'ocean'} onClick={() => void listen()} className="w-full text-2xl">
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
                audioEngine.playWoodTap(420 + index * 14);
                void say(clip, index, index);
              }}
              aria-label={`Nghe câu: ${item.text}`}
              className={cn(
                'flex min-h-14 w-full scroll-my-28 flex-wrap items-center gap-x-[0.32em] rounded-2xl py-1.5 pl-[calc(0.75rem+1.1em)] pr-3 text-left font-sans text-[1.35rem] leading-[1.35] transition-[background-color,color] duration-200 ease-[var(--ease-ui)] cursor-pointer sm:text-[1.6rem]',
                line === index ? 'bg-honey-soft text-foreground' : 'text-foreground/85 [@media(hover:hover)]:hover:bg-muted/70',
                line !== null && line !== index && 'text-foreground/55'
              )}
            >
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
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
