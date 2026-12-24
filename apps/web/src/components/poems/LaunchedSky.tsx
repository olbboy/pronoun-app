import { POEM_WAYS } from '@/lib/poem-progress';
import { PoemKite } from './PoemKite';

const REST = 'motion-safe:animate-[vv-kite-rest_700ms_var(--ease-out-quart)_2.4s_both]';

/** The sky over the rice field after the third bow: the chick holds the string of the kite that has gone up. */
export function LaunchedSky({ illustrationKey }: { illustrationKey: string }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden rounded-[28px] bg-ocean-soft bg-[url(/illustrations/poem-field-wide.webp)] bg-cover bg-bottom"
      role="status"
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={`absolute inset-0 h-full w-full ${REST}`} aria-hidden="true">
        <path d="M28 67 Q46 74 63 32" fill="none" stroke="var(--foreground)" strokeOpacity="0.6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute left-[63%] top-[6%] aspect-[200/280] h-[66%] -translate-x-1/2">
        <div className={REST}>
          <PoemKite illustrationKey={illustrationKey} done={POEM_WAYS} />
        </div>
      </div>
      <img src="/illustrations/mascot-ga-vui-cut.webp" alt="" className="absolute bottom-[7%] left-[20%] h-[40%] -translate-x-1/2 object-contain" />
      <p className="absolute bottom-3 left-[65%] -translate-x-1/2 whitespace-nowrap rounded-full bg-card/90 px-4 py-1.5 text-center font-display text-lg font-extrabold text-foreground sm:text-xl">
        Diều của con bay rồi!
      </p>
    </div>
  );
}
