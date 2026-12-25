import { POEM_WAYS, type PoemWay } from '@/lib/poem-progress';
import { cn } from '@/lib/utils';
import type { CSSProperties } from 'react';

const BOWS: Record<PoemWay, { x: number; y: number; turn: number; color: string }> = {
  nghe: { x: 91, y: 213, turn: -16, color: 'var(--ocean)' },
  nhip: { x: 109, y: 236, turn: 14, color: 'var(--coral)' },
  nho: { x: 93, y: 259, turn: -14, color: 'var(--bamboo)' },
};

const TAIL = 'M100 190 C98 202 89 206 91 213 C94 223 111 226 109 236 C107 246 91 249 93 259 C95 266 104 268 108 274';

const PAPER = 'oklch(0.96 0.035 85)';

/** Two loops and the knot between them. */
const BOW = 'M0 0 C-7 -9 -16 -9 -17 -2 C-18 7 -8 7 0 0 Z M0 0 C7 -9 16 -9 17 -2 C18 7 8 7 0 0 Z M-3.1 0 a3.1 3.1 0 1 0 6.2 0 a3.1 3.1 0 1 0 -6.2 0 Z';

/** One paper bow. Untied it is plain paper; it takes its colour when it is earned. */
export function PoemBow({ way, tied }: { way: PoemWay; tied: boolean }) {
  return (
    <g
      className="transition-[fill,stroke,transform] duration-300 ease-[var(--ease-out-quart)]"
      style={{ transform: `scale(${tied ? 1 : 0.92})` }}
      fill={tied ? BOWS[way].color : PAPER}
      stroke={tied ? 'var(--card)' : 'color-mix(in oklch, var(--foreground) 45%, transparent)'}
      strokeWidth={tied ? 3.6 : 1.6}
      paintOrder={tied ? 'stroke' : undefined}
      strokeLinejoin="round"
    >
      <path d={BOW} />
    </g>
  );
}

interface PoemKiteProps {
  illustrationKey: string;
  done: readonly PoemWay[];
  /** Offsets the sway so that a sky of kites never moves in step. */
  index?: number;
  className?: string;
}

/** A six-sided paper kite that carries the poem's painting and a tail with three bows. */
export function PoemKite({ illustrationKey, done, index = 0, className }: PoemKiteProps) {
  const flying = done.length >= POEM_WAYS.length;
  return (
    <span
      className={cn('vv-kite relative block aspect-[200/280] w-full', className)}
      style={{ '--sway-delay': `${(index % 5) * -1.3}s`, '--sway-dur': `${5.2 + (index % 3) * 0.9}s` } as CSSProperties}
    >
      <img
        src={`/illustrations/${illustrationKey}.webp`}
        alt=""
        loading="eager"
        decoding="async"
        onError={(event) => {
          const img = event.currentTarget;
          if (!img.src.endsWith('/play-kite.webp')) img.src = '/illustrations/play-kite.webp';
        }}
        className="absolute left-0 top-0 aspect-square w-full bg-[oklch(0.96_0.035_85)] object-cover [clip-path:polygon(50%_3%,95%_26%,95%_71%,50%_97%,5%_71%,5%_26%)]"
      />
      <svg viewBox="0 0 200 280" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        {/* One paper ribbon runs from the sail through all three bows. */}
        <g fill="none" strokeLinecap="round">
          <path d={TAIL} stroke="oklch(0.3 0.03 55 / 0.45)" strokeWidth="8" />
          <path d={TAIL} stroke={flying ? 'var(--honey)' : PAPER} strokeWidth="5" />
        </g>
        {/* Rim: a wide paper edge, and a thin line that keeps it apart from the sky */}
        <g fill="none" strokeLinejoin="round">
          <path d="M100 6 L190 52 L190 142 L100 194 L10 142 L10 52 Z" stroke="oklch(0.3 0.03 55 / 0.28)" strokeWidth="11" />
          <path
            d="M100 6 L190 52 L190 142 L100 194 L10 142 L10 52 Z"
            stroke={flying ? 'var(--honey)' : PAPER}
            strokeWidth="8"
          />
        </g>
        {POEM_WAYS.map((way) => (
          <g key={way} transform={`translate(${BOWS[way].x} ${BOWS[way].y}) rotate(${BOWS[way].turn})`}>
            <g transform={`scale(${done.includes(way) ? 1.45 : 1.15})`}>
              <PoemBow way={way} tied={done.includes(way)} />
            </g>
          </g>
        ))}
      </svg>
    </span>
  );
}
