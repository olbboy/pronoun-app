import { audioEngine } from '@/lib/audio-engine';
import type { TiltStatus } from '@/lib/platform/use-device-tilt';
import { cn } from '@/lib/utils';
import { Smartphone } from 'lucide-react';

interface TiltToggleProps {
  status: TiltStatus;
  onStart: () => void;
  onStop: () => void;
  /** `dark` sits on the night-studio stages, `light` on paper-coloured ones. */
  tone?: 'dark' | 'light';
  className?: string;
}

/**
 * "Tilt the device" switch for a 3D stage. Renders nothing where there is no motion sensor
 * (desktop) or the person prefers reduced motion, so no dead control ever shows.
 */
export function TiltToggle({ status, onStart, onStop, tone = 'light', className }: TiltToggleProps) {
  if (status === 'unsupported') return null;

  const active = status === 'active';
  const denied = status === 'denied';

  return (
    <button
      type="button"
      disabled={denied}
      aria-pressed={active}
      onClick={() => {
        audioEngine.playWoodTap(active ? 430 : 560);
        if (active) onStop();
        else onStart();
      }}
      className={cn(
        'inline-flex min-h-14 items-center gap-2 rounded-2xl border px-4 py-2 font-display text-xs font-extrabold transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] enabled:cursor-pointer disabled:opacity-60',
        tone === 'dark'
          ? active
            ? 'border-amber-200 bg-amber-300 text-slate-950'
            : 'border-white/20 bg-white/10 text-amber-100 hover:bg-white/20'
          : active
            ? 'border-honey bg-honey text-foreground shadow-craft-sm'
            : 'border-border/75 bg-card text-foreground shadow-craft-sm hover:bg-muted',
        className
      )}
    >
      <Smartphone className={cn('h-4 w-4 shrink-0', active && 'motion-safe:animate-[gentle-wiggle_1.6s_ease-in-out_infinite]')} />
      <span className="whitespace-nowrap">
        {denied ? 'Máy chưa cho dùng cảm biến' : active ? 'Đang nghiêng máy' : 'Nghiêng máy'}
      </span>
    </button>
  );
}
