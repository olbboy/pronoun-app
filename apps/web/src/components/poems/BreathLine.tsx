import type { PoemLine } from '@vanvui/phonics-engine';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/** How many tiếng come before the end of a beat that lies nearest the middle of the line. */
function breathOf(line: PoemLine): number {
  let sum = 0;
  let best = line.words.length;
  for (const beat of line.beats) {
    sum += beat;
    if (Math.abs(sum - line.words.length / 2) < Math.abs(best - line.words.length / 2)) best = sum;
  }
  return best;
}

interface BreathLineProps {
  line: PoemLine;
  children: (word: PoemLine['words'][number], index: number) => ReactNode;
}

/**
 * The tiếng of a line in two halves, so a line too long for the screen breaks where the voice takes a breath.
 * The parent is padded by 1.1em, which the first half takes back: the rest of a broken line is set in, like
 * in a printed poem, and is not taken for a new one.
 */
export function BreathLine({ line, children }: BreathLineProps) {
  const breath = breathOf(line);
  return [line.words.slice(0, breath), line.words.slice(breath)].map((half, at) => (
    <span key={at} className={cn('flex flex-wrap items-center gap-x-[0.32em]', at === 0 && '-ml-[1.1em]')}>
      {half.map((word, w) => children(word, at * breath + w))}
    </span>
  ));
}
