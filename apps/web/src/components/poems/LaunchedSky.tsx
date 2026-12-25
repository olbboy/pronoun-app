import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { POEM_WAYS, type PoemWay } from '@/lib/poem-progress';
import type { Poem } from '@vanvui/phonics-engine';
import { ArrowRight, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { PoemKite } from './PoemKite';

interface LaunchedSkyProps {
  poem: Poem;
  next: Poem;
  nextDone: readonly PoemWay[];
  onClose: () => void;
}

/**
 * The third bow is tied: the whole screen becomes the sky over the rice field. The kite climbs from the
 * chick's hand on its string, and the next kite waits on the grass as one big picture to touch.
 */
export function LaunchedSky({ poem, next, nextDone, onClose }: LaunchedSkyProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    // The sky itself takes the focus: a ring around the close button would point the child at the way out.
    dialog.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-label="Diều của con bay rồi!"
      onClose={onClose}
      data-testid="launched-sky"
      className="m-0 outline-none h-dvh max-h-none w-screen max-w-none overflow-hidden bg-ocean-soft [--hand-x:36%] [--hand-y:74%] landscape:[--hand-x:24%] landscape:[--hand-y:66%]"
    >
      <picture>
        <source media="(orientation: landscape)" srcSet="/illustrations/poem-field-wide.webp" />
        <img src="/illustrations/poem-field-tall.webp" alt="" className="absolute inset-0 h-full w-full object-cover object-bottom" />
      </picture>

      {/* Tied behind the sail's left edge, clear of the tail. String and kite grow out of the chick's hand together, so the string never lets go of either end. */}
      <div className="absolute inset-0 origin-[var(--hand-x)_var(--hand-y)] motion-safe:animate-[vv-kite-climb_2.8s_cubic-bezier(0.3,0.5,0.25,1)_both]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {[
            ['M36 74 Q50 60 36 36', 'landscape:hidden'],
            ['M24 66 Q43 68 46 40', 'portrait:hidden'],
          ].map(([path, only]) => (
            <path key={only} d={path} className={only} fill="none" stroke="var(--foreground)" strokeOpacity="0.6" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <div className="absolute left-[52%] top-[36%] w-[min(54vw,36dvh)] -translate-x-1/2 -translate-y-1/2 landscape:left-[53%] landscape:top-[40%] landscape:w-[40dvh]">
          <PoemKite illustrationKey={poem.illustrationKey} done={POEM_WAYS} />
        </div>
      </div>

      <img
        src="/illustrations/mascot-ga-vui-cut.webp"
        alt=""
        className="absolute left-[var(--hand-x)] top-[var(--hand-y)] w-[min(42vw,36dvh)] -translate-x-[86%] -translate-y-[36%]"
      />

      <div className="absolute inset-x-0 top-0 flex items-center gap-3 pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] pt-[max(1rem,var(--sat))]">
        <Button variant="secondary" size="kidIcon" className="shrink-0" aria-label={`Về bài ${poem.title}`} onClick={() => dialog.current?.close()}>
          <X className="h-6 w-6" />
        </Button>
        <p role="status" className="rounded-full bg-card/92 px-5 py-2 font-display text-lg font-extrabold text-foreground shadow-craft-sm sm:text-2xl">
          Diều của con bay rồi!
        </p>
      </div>

      <Link
        to={`/dong-tho/${next.id}`}
        aria-label={`Cánh diều tiếp theo: ${next.title}`}
        onClick={() => audioEngine.playWoodTap(540)}
        className="absolute bottom-[max(1.75rem,var(--sab))] right-[max(1rem,var(--sar))] flex w-[min(50vw,21rem)] flex-col items-center transition-transform duration-150 ease-[var(--ease-ui)] active:scale-[0.97] motion-safe:animate-[vv-kite-rest_600ms_var(--ease-out-quart)_2.2s_both] short:w-44 sm:right-[max(2.5rem,var(--sar))]"
      >
        <PoemKite illustrationKey={next.illustrationKey} done={nextDone} index={1} className="w-[min(36vw,26dvh)]" />
        <span className="mt-1 flex min-h-14 w-full items-center gap-2 rounded-[22px] bg-card py-2 pl-4 pr-2 shadow-craft-md">
          <span className="min-w-0 flex-1 font-display text-balance text-base font-extrabold leading-tight text-foreground sm:text-2xl short:text-base!">{next.title}</span>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-coral text-white">
            <ArrowRight className="h-7 w-7" strokeWidth={2.8} />
          </span>
        </span>
      </Link>
    </dialog>
  );
}
