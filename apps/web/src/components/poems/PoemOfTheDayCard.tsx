import { audioEngine } from '@/lib/audio-engine';
import { poemOfTheDay } from '@/lib/poem-progress';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { getRecommendedPoemBand, poemsInBand } from '@vanvui/phonics-engine';
import { Wind } from 'lucide-react';
import { Link } from 'react-router-dom';

/** The way into Đồng Thơ from other places: one poem for today, chosen for the child's age. */
export function PoemOfTheDayCard({ className }: { className?: string }) {
  const { state } = useAppStore();
  const poem = poemOfTheDay(poemsInBand(getRecommendedPoemBand(state.profile?.ageYears)), state.poemWays, new Date());
  return (
    <Link
      to={`/dong-tho/${poem.id}`}
      data-testid="poem-of-the-day"
      onClick={() => audioEngine.playWoodTap(540)}
      className={cn(
        'flex min-h-16 items-center gap-3 rounded-3xl border border-honey/45 bg-honey-soft p-2 pr-4 shadow-craft-sm transition-transform duration-150 ease-[var(--ease-ui)] active:scale-[0.98]',
        className
      )}
    >
      <img
        src={`/illustrations/${poem.illustrationKey}.webp`}
        alt=""
        onError={(event) => {
          const img = event.currentTarget;
          if (!img.src.endsWith('/play-kite.webp')) img.src = '/illustrations/play-kite.webp';
        }}
        className="h-14 w-14 shrink-0 rounded-2xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-honey-ink">Bài thơ hôm nay</span>
        <span className="block truncate font-display text-base font-extrabold text-foreground">{poem.title}</span>
      </span>
      <Wind className="h-6 w-6 shrink-0 text-honey-ink" />
    </Link>
  );
}
