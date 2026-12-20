import { SyllableStage } from '@/components/phonics/SyllableStage';
import { ToneContourChip } from '@/components/phonics/ToneContourChip';
import { RelightCard3D } from '@/components/three/RelightCard3D';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { WORLD_ACCENT_STYLES, WORLD_DESTINATIONS } from '@/components/world/worldDestinations';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { blendSyllable, TONE_CATALOG, type ToneId } from '@vanvui/phonics-engine';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

gsap.registerPlugin(ScrollTrigger);

const DEMO_ONSETS = ['b', 'c', 'm', 'gh', 'nh', 'tr'] as const;
const DEMO_RIMES = ['a', 'o', 'e', 'iêu', 'am', 'uôi'] as const;

const WORLD_PREVIEW_IDS = ['village', 'reading', 'tones', 'explore'] as const;

const SPECIMEN_LETTERS = [
  { glyph: 'a', note: 'Chữ a một tầng', audioKey: 'letters/a', fallback: 'chữ a', tone: 'tile-coral' },
  { glyph: 'g', note: 'Chữ g nét tròn', audioKey: 'letters/g', fallback: 'chữ gờ', tone: 'tile-ocean' },
  { glyph: 'ế', note: 'Dấu mũ + sắc thoáng', audioKey: 'letters/ee', fallback: 'chữ ê', tone: 'tile-honey' },
  { glyph: 'ộ', note: 'Dấu mũ + nặng rõ', audioKey: 'letters/oo', fallback: 'chữ ô', tone: 'tile-jade' },
] as const;

export function LandingPage() {
  const { state } = useAppStore();
  const pageRef = useRef<HTMLDivElement | null>(null);
  const [onset, setOnset] = useState<string>('b');
  const [rime, setRime] = useState<string>('o');
  const [tone, setTone] = useState<ToneId>('huyen');
  const [previewRegion, setPreviewRegion] = useState<'north' | 'south'>('north');

  const blend = useMemo(() => blendSyllable(onset, rime, tone), [onset, rime, tone]);

  const worldPreviews = useMemo(
    () =>
      WORLD_PREVIEW_IDS.map((id) => WORLD_DESTINATIONS.find((d) => d.id === id)!).filter(Boolean),
    []
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.utils.toArray<HTMLElement>('.story-reveal').forEach((section) => {
        gsap.from(section, {
          y: 20,
          opacity: 0,
          duration: 0.55,
          ease: 'power3.out',
          immediateRender: false,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 88%',
            once: true,
          },
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  function handleAuditionRegion(region: 'north' | 'south') {
    setPreviewRegion(region);
    audioEngine.setVoicePreferences({ teacherRegion: region });
    void audioEngine.playClipOrSpeak('spell/bo-huyen', 'bờ o bo. huyền bò.');
  }

  const primaryHref = state.profile ? '/hoc' : '/bat-dau';

  return (
    <div ref={pageRef} className="bg-world-canvas min-h-dvh text-foreground">
      {/* Compact Floating Portal Navigation */}
      <header className="sticky top-0 z-30 px-3 pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-6">
        <div className="world-glass mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full px-3 sm:h-16 sm:px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/illustrations/mascot-ga-nang.webp"
              alt="Bé Gà Nắng Vần Vui"
              loading="eager"
              className="h-10 w-10 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10 shadow-craft-sm"
            />
            <div className="leading-none">
              <span className="block font-display text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                Vần Vui
              </span>
              <span className="hidden text-[11px] font-bold text-muted-foreground sm:block">
                Ngôi Làng Đánh Vần 3–6 Tuổi
              </span>
            </div>
          </Link>

          <nav
            aria-label="Điều hướng nhanh"
            className="hidden items-center gap-6 text-sm font-bold text-muted-foreground md:flex"
          >
            <a href="#choi-thu" className="transition-colors hover:text-foreground">
              Thử ghép vần
            </a>
            <a href="#trong-lang" className="transition-colors hover:text-foreground">
              Khám phá làng
            </a>
            <a href="#danh-cho-ba-me" className="transition-colors hover:text-foreground">
              Dành cho ba mẹ
            </a>
          </nav>

          <Button asChild size="sm" variant="default" className="rounded-full ps-4 pe-3.5">
            <Link to={primaryHref}>
              <span>{state.profile ? 'Chơi tiếp' : 'Vào Ngôi Làng'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </header>

      {/* Hero Portal — Sunlit Storybook Gate */}
      <section className="relative overflow-hidden pb-10 pt-7 sm:pb-16 sm:pt-12">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="hero-stagger inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-honey-soft px-3.5 py-1.5 font-display text-xs font-extrabold text-honey-ink shadow-craft-sm">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-coral" />
              <span>Miễn phí · Không quảng cáo · Bé 3–6 tuổi</span>
            </div>

            <h1 className="hero-stagger mt-4 font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.3rem]">
              Ngôi làng đánh vần vui cho bé 3–6 tuổi
            </h1>

            <p className="hero-stagger mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Bé làm quen 29 chữ cái, ghép vần, nghe 6 dấu thanh và tập đọc thơ qua trò chơi sinh động — giọng đọc chuẩn hai miền Bắc – Nam, an toàn cho đôi mắt nhỏ.
            </p>

            <div className="hero-stagger mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" variant="default" className="min-h-14 rounded-2xl ps-6 pe-5 text-base">
                <Link to={primaryHref}>
                  <span>
                    {state.profile
                      ? `Chơi tiếp cùng bé ${state.profile.displayName}`
                      : 'Vào Ngôi Làng ngay'}
                  </span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-h-14 rounded-2xl ps-5 pe-6 text-base">
                <a href="#choi-thu">
                  <Sparkles className="h-5 w-5 text-coral" />
                  <span>Thử ghép 1 tiếng vui</span>
                </a>
              </Button>
            </div>

            <div className="hero-stagger mt-5 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean-soft/90 px-3 py-1 text-ocean-ink">
                <span className="h-2 w-2 rounded-full bg-ocean" /> Âm đầu Xanh
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-soft/90 px-3 py-1 text-coral-ink">
                <span className="h-2 w-2 rounded-full bg-coral" /> Vần Đỏ san hô
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-honey-soft px-3 py-1 text-honey-ink">
                <span className="h-2 w-2 rounded-full bg-honey" /> 6 Dấu thanh Vàng
              </span>
            </div>
          </div>

          {/* Focal Storybook Art Frame */}
          <div className="hero-stagger lg:col-span-6">
            <RelightCard3D className="rounded-[30px] bg-card p-2.5 shadow-craft-lg outline outline-1 -outline-offset-1 outline-black/10 sm:p-3">
              <div className="overflow-hidden rounded-[20px] outline outline-1 -outline-offset-1 outline-black/10">
                <img
                  src="/illustrations/hero-village.webp"
                  alt="Ngôi làng đánh vần ấm áp với các khối chữ gỗ và khung cảnh làng quê Việt Nam"
                  loading="eager"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              <div className="mt-3 flex items-center gap-3.5 rounded-[20px] bg-background/95 p-3.5 shadow-craft-sm">
                <img
                  src="/illustrations/mascot-ga-nang.webp"
                  alt="Bé Gà Nắng đồng hành"
                  loading="eager"
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-extrabold text-foreground">
                    Bé Gà Nắng chào ba mẹ và bé!
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    “Chạm vào loa hoặc thử ghép chữ bên dưới cùng mình nhé!”
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void audioEngine.playPraise('welcome')}
                  aria-label="Nghe Bé Gà Nắng chào bé"
                  className="tile-tactile tile-honey-solid inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl cursor-pointer"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
            </RelightCard3D>
          </div>
        </div>
      </section>

      {/* Section 2: Unified Montessori Wooden Try-a-Word Toy Tray */}
      <section id="choi-thu" className="story-reveal mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-xl text-center">
          <Badge variant="ocean">Chơi thử ngay</Badge>
          <h2 className="mt-2.5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
            Thử ghép một tiếng thật vui
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            Chạm chọn chữ Xanh, chữ Đỏ và dấu thanh để nghe đánh vần từng nhịp.
          </p>
        </div>

        <div className="mt-7 space-y-4">
          <SyllableStage onset={onset} rime={rime} result={blend} />

          {/* Unified Concentric Toy Tray (rounded-[28px] outer + p-4 -> rounded-[16px] compartments) */}
          <div className="grid gap-3.5 rounded-[28px] border border-border/75 bg-card/90 p-3.5 shadow-craft-md sm:p-5 md:grid-cols-3">
            <div className="rounded-[18px] bg-ocean-soft/35 p-3.5">
              <p className="mb-2.5 font-display text-xs font-extrabold uppercase tracking-wider text-ocean-ink">
                1. Âm đầu (Xanh)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ONSETS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(420);
                      setOnset(item);
                    }}
                    className={`tile-tactile min-h-14 rounded-2xl font-display text-2xl font-bold cursor-pointer ${
                      onset === item ? 'tile-ocean-solid' : 'tile-ocean'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[18px] bg-coral-soft/35 p-3.5">
              <p className="mb-2.5 font-display text-xs font-extrabold uppercase tracking-wider text-coral-ink">
                2. Vần (Đỏ san hô)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_RIMES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(520);
                      setRime(item);
                    }}
                    className={`tile-tactile min-h-14 rounded-2xl font-display text-2xl font-bold cursor-pointer ${
                      rime === item ? 'tile-coral-solid' : 'tile-coral'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[18px] bg-honey-soft/45 p-3.5">
              <p className="mb-2.5 font-display text-xs font-extrabold uppercase tracking-wider text-honey-ink">
                3. 6 Dấu thanh (Vàng)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {TONE_CATALOG.map((t) => (
                  <ToneContourChip
                    key={t.id}
                    tone={t}
                    compact
                    selected={tone === t.id}
                    onClick={() => {
                      audioEngine.playToneContour(t.id);
                      setTone(t.id);
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: 4 Visual World Landmarks Preview */}
      <section id="trong-lang" className="story-reveal mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <Badge variant="jade">Bên trong Ngôi Làng</Badge>
            <h2 className="mt-2.5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Mỗi góc nhỏ là một trò chơi vui
            </h2>
          </div>
          <Button asChild variant="outline" size="default" className="rounded-2xl ps-5 pe-4">
            <Link to={primaryHref}>
              <span>Mở toàn bộ Ngôi Làng</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {worldPreviews.map((dest) => {
            const Icon = dest.icon;
            const styles = WORLD_ACCENT_STYLES[dest.accent];
            return (
              <Link
                key={dest.id}
                to={dest.to}
                onClick={() => audioEngine.playWoodTap(500)}
                className={cn(
                  'group flex flex-col overflow-hidden rounded-[26px] border bg-card p-2 shadow-craft-sm transition-[transform,box-shadow,border-color] duration-150 ease-[var(--ease-ui)] hover:-translate-y-0.5 hover:shadow-craft-md active:scale-[0.96]',
                  styles.cardBorder
                )}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-muted outline outline-1 -outline-offset-1 outline-black/10">
                  <img
                    src={dest.artwork}
                    alt={dest.label}
                    loading="eager"
                    className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-ui)] group-hover:scale-105"
                  />
                  <span
                    className={cn(
                      'absolute left-2.5 top-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl shadow-craft-sm',
                      styles.badgeBg
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="px-2 pb-2 pt-3">
                  <p className="font-display text-base font-extrabold text-foreground sm:text-lg">
                    {dest.label}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground sm:text-sm">
                    {dest.kidSubtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Section 4: Editorial Asymmetric Craft Proof Showcase (Zero Generic 3-Column SaaS Slop!) */}
      <section
        id="danh-cho-ba-me"
        className="story-reveal border-y border-border/70 bg-card/65 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge variant="default">Ba mẹ yên tâm</Badge>
            <h2 className="mt-2.5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Chăm chút từng nét chữ, giọng đọc và đôi mắt bé 3–6 tuổi
            </h2>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-12">
            {/* Left Interactive Specimen (7 cols): Single-Story Kids Typography Craft */}
            <Card className="rounded-[28px] border border-border/70 bg-card shadow-craft-md lg:col-span-7">
              <CardContent className="flex h-full flex-col justify-between p-5 sm:p-7">
                <div>
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-coral-ink">
                    Chữ nét đơn · Chạm nghe thử
                  </span>
                  <h3 className="mt-1.5 font-display text-2xl font-extrabold text-foreground">
                    Dáng chữ một tầng giống vở tập viết Lớp 1
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    Chữ <em>a</em> và <em>g</em> không móc rườm rà, dấu mũ và dấu thanh tách thoáng trên đường kẻ rõ ràng để bé 3–6 tuổi nhận mặt chữ ngay từ lần đầu.
                  </p>
                </div>

                {/* Interactive Notebook-Line Specimen Strip */}
                <div className="mt-6 grid grid-cols-2 gap-3 rounded-[20px] border border-border/65 bg-background/85 p-3.5 sm:grid-cols-4">
                  {SPECIMEN_LETTERS.map((item) => (
                    <button
                      key={item.glyph}
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(490);
                        void audioEngine.playClipOrSpeak(item.audioKey, item.fallback);
                      }}
                      className={cn(
                        'tile-tactile flex flex-col items-center justify-center rounded-2xl px-3 py-4 text-center cursor-pointer',
                        item.tone
                      )}
                    >
                      <span className="font-display text-4xl font-extrabold leading-[1.3] sm:text-5xl">
                        {item.glyph}
                      </span>
                      <span className="mt-1.5 text-[11px] font-bold leading-snug opacity-85">
                        {item.note}
                      </span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Right Asymmetric Stack (5 cols): Live Bi-Regional Voice Audition + Eye-Safe Promise */}
            <div className="flex flex-col gap-5 lg:col-span-5">
              <Card className="rounded-[28px] border border-ocean/25 bg-ocean-soft/35 shadow-craft-sm">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-extrabold uppercase tracking-wider text-ocean-ink">
                      Giọng đọc hai miền Bắc – Nam
                    </span>
                    <Volume2 className="h-4 w-4 text-ocean" />
                  </div>
                  <h3 className="mt-1.5 font-display text-xl font-extrabold text-foreground">
                    Nghe thử phát âm đánh vần chuẩn
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Hai nhịp học linh hoạt (23 bài làm quen &amp; 125 bài chuẩn bị Lớp 1), chọn tự do giọng Cô Huyền hoặc Cô Mai.
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleAuditionRegion('north')}
                      className={cn(
                        'tile-tactile inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl px-3 font-display text-xs font-extrabold cursor-pointer sm:text-sm',
                        previewRegion === 'north' ? 'tile-ocean-solid' : 'tile-ocean'
                      )}
                    >
                      <Volume2 className="h-4 w-4 shrink-0" />
                      <span>Miền Bắc</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAuditionRegion('south')}
                      className={cn(
                        'tile-tactile inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl px-3 font-display text-xs font-extrabold cursor-pointer sm:text-sm',
                        previewRegion === 'south' ? 'tile-coral-solid' : 'tile-coral'
                      )}
                    >
                      <Volume2 className="h-4 w-4 shrink-0" />
                      <span>Miền Nam</span>
                    </button>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[28px] border border-bamboo/25 bg-bamboo-soft/35 shadow-craft-sm">
                <CardContent className="flex items-start gap-3.5 p-5 sm:p-6">
                  <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-bamboo-soft text-bamboo-ink">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-extrabold text-foreground">
                      An toàn, bảo vệ đôi mắt nhỏ
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      Không quảng cáo, không hỏi email hay số điện thoại; có Cổng Ba Mẹ riêng và nhắc nghỉ mắt dịu nhẹ sau mỗi 15 phút.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Final Crafted Sunlit Storybook Invitation CTA */}
      <section className="story-reveal mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="relative overflow-hidden rounded-[32px] border border-honey/45 bg-gradient-to-br from-card via-honey-soft/45 to-coral-soft/35 p-7 text-center shadow-craft-lg sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none hidden select-none sm:block"
          >
            <span className="tile-coral absolute left-7 top-7 inline-flex h-12 w-12 -rotate-6 items-center justify-center rounded-2xl font-display text-2xl font-extrabold opacity-80">
              a
            </span>
            <span className="tile-ocean absolute right-9 top-8 inline-flex h-12 w-12 rotate-6 items-center justify-center rounded-2xl font-display text-2xl font-extrabold opacity-80">
              b
            </span>
            <span className="tile-honey absolute bottom-8 left-12 inline-flex h-11 w-11 rotate-6 items-center justify-center rounded-2xl font-display text-xl font-extrabold opacity-80">
              ô
            </span>
            <span className="tile-jade absolute bottom-8 right-12 inline-flex h-11 w-11 -rotate-6 items-center justify-center rounded-2xl font-display text-xl font-extrabold opacity-80">
              c
            </span>
          </div>

          <img
            src="/illustrations/mascot-ga-nang.webp"
            alt="Bé Gà Nắng vẫy tay"
            loading="eager"
            className="mx-auto h-24 w-24 rounded-[26px] object-cover shadow-craft-md outline outline-1 -outline-offset-1 outline-black/10"
          />
          <h2 className="mt-5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
            Cùng bé ghép tiếng đầu tiên trong 20 giây
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-base text-muted-foreground">
            Chọn tên gọi ở nhà, độ tuổi 3–6 và bạn thú đồng hành là bé có thể vào chơi ngay.
          </p>
          <div className="mt-7 flex justify-center">
            <Button asChild size="kid" variant="default" className="ps-8 pe-7">
              <Link to={primaryHref}>
                <span>Vào Ngôi Làng Vần Vui</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/70 bg-card/70 py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs font-semibold text-muted-foreground sm:flex-row sm:px-6">
          <p>Vần Vui — Ngôi Làng Đánh Vần Tiếng Việt cho bé 3–6 tuổi.</p>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {WORLD_DESTINATIONS.map((dest) => (
              <Link
                key={dest.id}
                to={dest.to}
                className="inline-flex min-h-11 items-center rounded-xl px-2.5 hover:bg-muted hover:text-foreground"
              >
                {dest.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
