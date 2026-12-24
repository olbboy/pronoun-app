import { AppShell } from '@/components/layout/AppShell';
import { PoemBeat } from '@/components/poems/PoemBeat';
import { PoemBow, PoemKite } from '@/components/poems/PoemKite';
import { LaunchedSky } from '@/components/poems/LaunchedSky';
import { PoemListen } from '@/components/poems/PoemListen';
import { PoemPainting } from '@/components/poems/PoemPainting';
import { PoemRecall } from '@/components/poems/PoemRecall';
import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { POEM_WAYS, poemOfTheDay, type PoemWay } from '@/lib/poem-progress';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { findPoemById, poemClips, POEM_BEDS, poemsInBand } from '@vanvui/phonics-engine';
import { ArrowLeft, Drum, Ear, Search, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

const WAY_META: Record<PoemWay, { label: string; icon: typeof Ear; active: string; idle: string }> = {
  nghe: { label: 'Nghe', icon: Ear, active: 'tile-ocean-solid', idle: 'border-ocean/45! text-ocean-ink' },
  nhip: { label: 'Gõ nhịp', icon: Drum, active: 'tile-coral-solid', idle: 'border-coral/45! text-coral-ink' },
  nho: { label: 'Nhớ thơ', icon: Search, active: 'tile-bamboo-solid', idle: 'border-bamboo/45! text-bamboo-ink' },
};

/** What to do, said once per visit: a child of three cannot read the instruction on the card. */
const WAY_GUIDE: Partial<Record<PoemWay, { clip: string; text: string }>> = {
  nhip: { clip: 'guide/poem-beat', text: 'Cô đọc một câu, rồi bé gõ trống theo nhịp câu ấy nhé!' },
  nho: { clip: 'guide/poem-recall', text: 'Có tiếng đang trốn trong bài thơ. Bé nghe rồi tìm nhé!' },
};
const heardGuides = new Set<PoemWay>();

export function PoemPage() {
  const { poemId = '' } = useParams();
  // Remounted per poem, so a new poem always starts from its first way with a quiet voice.
  return findPoemById(poemId) ? <PoemRoom key={poemId} poemId={poemId} /> : <Navigate to="/dong-tho" replace />;
}

function PoemRoom({ poemId }: { poemId: string }) {
  const poem = findPoemById(poemId)!;
  const { state, completePoemWay } = useAppStore();
  const done = state.poemWays[poem.id] ?? [];
  const [way, setWay] = useState<PoemWay>('nghe');
  const [progress, setProgress] = useState<number | null>(null);
  const [launched, setLaunched] = useState(false);
  const bed = POEM_BEDS.find((item) => item.band === poem.band)!;
  const clips = poemClips(poem);
  const [playClip, talkClip] = clips.slice(-2);
  const next = poemOfTheDay(
    poemsInBand(poem.band).filter((item) => item.id !== poem.id),
    state.poemWays,
    new Date()
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => audioEngine.stopAll();
  }, []);

  /** Reading again brings the painting and its sun back in place of the kite. */
  const follow = useCallback((share: number | null) => {
    setProgress(share);
    if (share !== null) setLaunched(false);
  }, []);

  const finish = useCallback(
    (finished: PoemWay) => {
      const isNew = !done.includes(finished);
      completePoemWay(poem.id, finished);
      if (isNew && done.length === POEM_WAYS.length - 1) {
        setLaunched(true);
        audioEngine.playCelebrationChime();
        void audioEngine.playPraise('finish', { delayMs: 700 });
      } else {
        audioEngine.playSparklePop();
      }
    },
    [completePoemWay, done, poem.id]
  );

  const nextKite = (
    <Link
      to={`/dong-tho/${next.id}`}
      onClick={() => audioEngine.playWoodTap(540)}
      className="mt-5 flex min-h-20 items-center gap-4 rounded-[28px] border border-border/70 bg-card p-3 pr-5 shadow-craft-sm transition-transform duration-150 ease-[var(--ease-ui)] active:scale-[0.98] sm:mx-auto sm:w-fit"
    >
      <img
        src={`/illustrations/${next.illustrationKey}.webp`}
        alt=""
        onError={(event) => {
          const img = event.currentTarget;
          if (!img.src.endsWith('/play-kite.webp')) img.src = '/illustrations/play-kite.webp';
        }}
        className="h-16 w-16 rounded-2xl object-cover"
      />
      <span>
        <span className="block text-sm font-bold text-muted-foreground">Cánh diều tiếp theo</span>
        <span className="block font-display text-lg font-extrabold text-foreground">{next.title}</span>
      </span>
    </Link>
  );

  return (
    <AppShell dock={false}>
      <div className="flex items-center gap-3">
        <Button asChild variant="secondary" size="kidIcon" className="shrink-0">
          <Link to={`/dong-tho?tuoi=${poem.band}`} aria-label="Về Cánh Đồng Thơ" onClick={() => audioEngine.playWoodTap(440)}>
            <ArrowLeft className="h-6 w-6" />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-extrabold text-foreground sm:text-3xl">{poem.title}</h1>
          <p className="text-sm font-bold text-muted-foreground">
            Lứa {bed.name}, {bed.ages}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-5 spread:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] spread:grid-rows-[auto_1fr] spread:gap-x-7 lg:mt-5">
        <div className="space-y-6">
          <div className="relative">
            <PoemPainting
              illustrationKey={poem.illustrationKey}
              alt={`Tranh bài thơ ${poem.title}`}
              focus={poem.artFocus}
              progress={progress}
              className={way === 'nghe' || launched ? 'folded:aspect-[5/4] folded:max-h-[38dvh]' : 'folded:aspect-[16/9]'}
            />
            {launched ? (
              <LaunchedSky illustrationKey={poem.illustrationKey} />
            ) : null}
          </div>

          <div role="group" aria-label="Ba cách chơi với bài thơ" className="grid grid-cols-3 gap-2.5">
            {POEM_WAYS.map((item) => {
              const { label, icon: Icon, active, idle } = WAY_META[item];
              const selected = item === way;
              return (
                <button
                  key={item}
                  type="button"
                  id={`way-${item}`}
                  aria-pressed={selected}
                  data-testid={`way-${item}`}
                  aria-label={`${label}${done.includes(item) ? ', đã được nơ' : ''}`}
                  onClick={() => {
                    if (selected) return;
                    audioEngine.playWoodTap(520);
                    setLaunched(false);
                    setProgress(null);
                    setWay(item);
                    const guide = WAY_GUIDE[item];
                    if (!guide || heardGuides.has(item)) return audioEngine.stopAll();
                    heardGuides.add(item);
                    void audioEngine.playClipOrSpeak(guide.clip, guide.text);
                  }}
                  className={cn(
                    'tile-tactile relative flex min-h-20 flex-col items-center justify-center gap-1 rounded-3xl px-1 pb-2 pt-3 font-display text-base font-extrabold cursor-pointer',
                    selected ? active : cn('bg-card shadow-craft-sm', idle)
                  )}
                >
                  <Icon className="h-7 w-7" strokeWidth={2.3} />
                  {label}
                  <svg viewBox="-20 -13 40 26" className="absolute -top-3 h-7 w-11 drop-shadow-sm" aria-hidden="true">
                    <PoemBow way={item} tied={done.includes(item)} />
                  </svg>
                </button>
              );
            })}
          </div>
          {/* The next kite waits right under the one that has just gone up. */}
          {launched ? nextKite : null}
        </div>

        <div
          id="way-panel"
          role="region"
          aria-labelledby={`way-${way}`}
          className="rounded-[28px] border border-border/70 bg-card p-4 shadow-craft-md sm:p-6 spread:col-start-2 spread:row-span-2 spread:row-start-1 spread:self-start"
        >
          {way === 'nghe' ? <PoemListen poem={poem} onFinish={() => finish('nghe')} onProgress={follow} /> : null}
          {way === 'nhip' ? <PoemBeat poem={poem} onFinish={() => finish('nhip')} /> : null}
          {way === 'nho' ? <PoemRecall poem={poem} launched={launched} onFinish={() => finish('nho')} /> : null}
          <p className="mt-6 border-t border-border/70 pt-3 text-xs font-semibold text-muted-foreground">{poem.source}</p>
        </div>

        <section className="grid content-start gap-3 folded:md:grid-cols-2 spread:col-start-1" aria-label="Chơi cùng ba mẹ">
          {[
            { title: 'Chơi cùng ba mẹ', clip: playClip!, tone: 'bg-honey-soft' },
            { title: 'Kể ba mẹ nghe', clip: talkClip!, tone: 'bg-jade-soft' },
          ].map(({ title, clip, tone }) => (
            <div key={title} className={cn('flex items-start gap-3 rounded-[28px] p-4 sm:p-5', tone)}>
              <Button
                variant="secondary"
                size="kidIcon"
                className="shrink-0"
                aria-label={`Nghe: ${title}`}
                onClick={() => void audioEngine.playClipOrSpeak(clip.key, clip.lines[0]!)}
              >
                <Volume2 className="h-6 w-6" />
              </Button>
              <div>
                <h2 className="font-display text-lg font-extrabold text-foreground">{title}</h2>
                <p className="mt-0.5 text-base font-semibold text-foreground/85">{clip.lines[0]}</p>
              </div>
            </div>
          ))}
        </section>
      </div>

      {launched ? null : nextKite}
      {launched ? (
        <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden" aria-hidden="true">
          <div className="absolute left-1/2 top-0 -ml-24 w-48 animate-[vv-kite-fly_3.2s_cubic-bezier(0.35,0.1,0.55,0.9)_both]">
            <span className="absolute left-1/2 top-1/3 h-[110dvh] w-0.5 bg-foreground/45" />
            <PoemKite illustrationKey={poem.illustrationKey} done={POEM_WAYS} />
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
