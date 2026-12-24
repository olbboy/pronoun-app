import { AppShell } from '@/components/layout/AppShell';
import { PoemKite } from '@/components/poems/PoemKite';
import { audioEngine } from '@/lib/audio-engine';
import { isFlying, poemOfTheDay } from '@/lib/poem-progress';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { getRecommendedPoemBand, POEM_BEDS, poemsInBand, type AgeBand } from '@vanvui/phonics-engine';
import { Sun } from 'lucide-react';
import { useSearchParams, Link } from 'react-router-dom';

const BED_ART: Record<AgeBand, string> = {
  '3-4': '/illustrations/journey-sprout.webp',
  '4-5': '/illustrations/journey-bud.webp',
  '5-6': '/illustrations/journey-bloom.webp',
};

// No two neighbours hang at the same height or lean the same way: a sky, not a shelf.
const LEAN = ['-rotate-5', 'rotate-4', '-rotate-2', 'rotate-6'];
const DROP = ['translate-y-1', 'translate-y-6 md:translate-y-8', '', 'translate-y-5'];

/** Đồng Thơ: a rice field under an open sky. Every kite is a poem, and each age has its own sky. */
export function PoemFieldPage() {
  const { state } = useAppStore();
  const [params, setParams] = useSearchParams();
  const asked = POEM_BEDS.find((bed) => bed.band === params.get('tuoi'));
  const bed = asked ?? POEM_BEDS.find((item) => item.band === getRecommendedPoemBand(state.profile?.ageYears))!;
  const poems = poemsInBand(bed.band);
  const today = poemOfTheDay(poems, state.poemWays, new Date());
  const flying = poems.filter((poem) => isFlying(state.poemWays, poem.id)).length;

  return (
    <AppShell>
      <section className="relative isolate overflow-hidden rounded-[32px] border border-border/60 bg-ocean-soft shadow-craft-lg">
        <picture>
          <source media="(min-width: 768px)" srcSet="/illustrations/poem-field-wide.webp" />
          <img
            src="/illustrations/poem-field-tall.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-bottom"
          />
        </picture>

        <div className="px-4 pt-5 sm:px-7 sm:pt-7 short:px-5 short:pt-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-[1.75rem] font-extrabold text-foreground sm:text-4xl">Cánh Đồng Thơ</h1>
              <p className="mt-1 font-display text-base font-bold text-foreground/80 sm:text-lg">
                {flying === 0
                  ? 'Chạm một cánh diều để nghe thơ nhé!'
                  : flying === poems.length
                    ? 'Cả bầu trời diều của con đang bay!'
                    : `${flying} cánh diều đã bay cao. Mình thả thêm nhé!`}
              </p>
            </div>

            <div role="group" aria-label="Chọn lứa tuổi" className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {POEM_BEDS.map((item) => {
                const active = item.band === bed.band;
                return (
                  <button
                    key={item.band}
                    type="button"
                    data-testid={`bed-${item.band}`}
                    aria-pressed={active}
                    onClick={() => {
                      audioEngine.playWoodTap(480);
                      setParams({ tuoi: item.band }, { replace: true });
                    }}
                    className={cn(
                      'flex min-h-16 items-center justify-center gap-1 rounded-3xl border-[3px] px-0.5 py-1.5 text-left transition-[background-color,box-shadow,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:gap-2 sm:px-4',
                      active ? 'border-bamboo bg-card shadow-craft-md' : 'border-transparent bg-card/72 shadow-craft-sm [@media(hover:hover)]:hover:bg-card'
                    )}
                  >
                    <img src={BED_ART[item.band]} alt="" className="h-9 w-9 shrink-0 object-contain mix-blend-multiply sm:h-11 sm:w-11" />
                    <span className="leading-tight">
                      <span className="block font-display text-base font-extrabold text-foreground sm:text-lg">{item.name}</span>
                      <span className="block whitespace-nowrap text-xs font-bold text-muted-foreground">{item.ages}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <ul key={bed.band} className="grid grid-cols-2 gap-x-3 gap-y-5 px-4 pb-40 pt-6 sm:gap-x-6 sm:px-8 md:grid-cols-4 md:pb-44 md:pt-8 short:grid-cols-4">
          {poems.map((poem, index) => {
            const done = state.poemWays[poem.id] ?? [];
            const isToday = poem.id === today.id;
            return (
              <li key={poem.id} className={cn('relative', DROP[index % 4])}>
                <Link
                  to={`/dong-tho/${poem.id}`}
                  data-testid={`poem-${poem.id}`}
                  onClick={() => audioEngine.playWoodTap(500 + index * 22)}
                  className="group block rounded-[28px] text-center transition-transform duration-200 ease-[var(--ease-out-quart)] active:scale-[0.97]"
                  aria-label={`${poem.title}, ${done.length} trên 3 chiếc nơ${isToday ? ', bài thơ hôm nay' : ''}`}
                >
                  <svg viewBox="0 0 100 400" className="pointer-events-none absolute left-1/2 top-[30%] h-[56rem] w-56 overflow-visible" aria-hidden="true">
                    <path d="M0 0 Q36 130 150 400" fill="none" stroke="var(--foreground)" strokeOpacity="0.2" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <PoemKite
                    illustrationKey={poem.illustrationKey}
                    done={done}
                    index={index}
                    className={cn(LEAN[index % 4], "relative mx-auto max-w-[11.5rem] transition-[filter] duration-200 [@media(hover:hover)]:group-hover:brightness-[1.04]")}
                  />
                  <span
                    className={cn(
                      'relative mx-auto mt-1 flex min-h-12 w-fit max-w-full flex-col justify-center rounded-2xl px-3.5 py-1.5 font-display text-[0.95rem] font-extrabold leading-snug shadow-craft-sm sm:text-base',
                      'border-[3px] bg-card/95 text-foreground', isToday ? 'border-honey' : 'border-transparent'
                    )}
                  >
                    {/* The sun marks today's poem for a child who cannot read the words beside it. */}
                    {isToday ? (
                      <span className="flex items-center justify-center gap-1 text-xs font-bold leading-tight">
                        <Sun className="h-4.5 w-4.5 fill-honey text-honey" strokeWidth={2.6} />
                        Bài thơ hôm nay
                      </span>
                    ) : null}
                    <span className="text-balance">{poem.title}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="mx-auto mt-4 max-w-2xl px-2 text-center text-sm font-semibold text-muted-foreground">
        <span className="font-extrabold text-foreground">Ba mẹ ơi, lứa {bed.name}: </span>
        {bed.why}
      </p>
    </AppShell>
  );
}
