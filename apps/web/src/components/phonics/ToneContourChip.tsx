import { cn } from '@/lib/utils';
import type { ToneEntry } from '@vanvui/phonics-engine';

interface ToneContourChipProps {
  tone: ToneEntry;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  exampleOverride?: string;
  onClick?: () => void;
}

export function ToneContourChip({
  tone,
  selected = false,
  disabled = false,
  compact = false,
  exampleOverride,
  onClick,
}: ToneContourChipProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'tile-tactile flex flex-col items-center justify-center rounded-2xl cursor-pointer select-none focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:opacity-35 disabled:cursor-not-allowed',
        selected ? 'tile-honey-solid ring-2 ring-foreground/20 ring-offset-2 ring-offset-background' : 'tile-honey',
        compact ? 'min-h-[64px] px-3 py-2' : 'min-h-[82px] px-4 py-3'
      )}
    >
      <svg
        viewBox="0 0 100 60"
        className={cn('overflow-visible', compact ? 'h-6 w-12' : 'h-8 w-16')}
        aria-hidden="true"
      >
        <path
          d={tone.contourPath}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {tone.id === 'nang' ? <circle cx="72" cy="52" r="5" fill="currentColor" /> : null}
      </svg>
      <span className="mt-1 font-display text-sm font-bold leading-tight">
        {exampleOverride ?? tone.shortName}
      </span>
      {!compact ? (
        <span className="text-[11px] font-semibold opacity-80 leading-tight">{tone.shortName}</span>
      ) : null}
    </button>
  );
}
