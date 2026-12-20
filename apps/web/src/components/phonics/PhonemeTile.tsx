import { cn } from '@/lib/utils';
import type { PhonemeRole } from '@vanvui/phonics-engine';
import * as React from 'react';

interface PhonemeTileProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  sublabel?: string;
  roleType: PhonemeRole;
  selected?: boolean;
  size?: 'md' | 'lg' | 'xl';
  masteryRatio?: number;
}

export function PhonemeTile({
  label,
  sublabel,
  roleType,
  selected = false,
  size = 'lg',
  masteryRatio,
  className,
  ...props
}: PhonemeTileProps) {
  const toneClass =
    roleType === 'vowel'
      ? selected
        ? 'tile-coral-solid'
        : 'tile-coral'
      : roleType === 'tone'
        ? selected
          ? 'tile-honey-solid'
          : 'tile-honey'
        : selected
          ? 'tile-ocean-solid'
          : 'tile-ocean';

  const sizeClass =
    size === 'xl'
      ? 'min-h-[84px] min-w-[84px] px-5 py-3 text-4xl rounded-3xl'
      : size === 'lg'
        ? 'min-h-[64px] min-w-[64px] px-4 py-2.5 text-2xl sm:text-3xl rounded-2xl'
        : 'min-h-[56px] min-w-[56px] px-3 py-2 text-xl rounded-2xl';

  return (
    <button
      type="button"
      className={cn(
        'tile-tactile relative inline-flex flex-col items-center justify-center font-display font-bold leading-none cursor-pointer select-none focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:opacity-40',
        toneClass,
        sizeClass,
        selected && 'ring-2 ring-foreground/20 ring-offset-2 ring-offset-background',
        className
      )}
      {...props}
    >
      <span className="leading-[1.22]">{label}</span>
      {sublabel ? (
        <span
          className={cn(
            'mt-0.5 font-sans text-xs font-semibold tracking-normal',
            selected ? 'opacity-90' : 'opacity-75'
          )}
        >
          {sublabel}
        </span>
      ) : null}
      {typeof masteryRatio === 'number' ? (
        <span
          aria-hidden="true"
          className="mt-1.5 h-1.5 w-10 overflow-hidden rounded-full bg-foreground/12"
        >
          <span
            className="block h-full rounded-full bg-bamboo transition-[width] duration-300 ease-[var(--ease-ui)]"
            style={{ width: `${Math.round(Math.min(1, Math.max(0, masteryRatio)) * 100)}%` }}
          />
        </span>
      ) : null}
    </button>
  );
}
