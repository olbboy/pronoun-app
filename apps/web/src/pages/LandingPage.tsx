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
import { ArrowRight, BookOpen, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const DEMO_ONSETS = ['b', 'c', 'm', 'gh', 'nh', 'tr'] as const;
const DEMO_RIMES = ['a', 'o', 'e', 'iêu', 'am', 'uôi'] as const;

const WORLD_PREVIEW_IDS = ['village', 'reading', 'tones', 'explore'] as const;

export function LandingPage() {
  const { state } = useAppStore();
  const heroRef = useRef<HTMLDivElement | null>(null);
  const [onset, setOnset] = useState<string>('b');
  const [rime, setRime] = useState<string>('o');
  const [tone, setTone] = useState<ToneId>('huyen');

  const blend = useMemo(() => blendSyllable(onset, rime, tone), [onset, rime, tone]);

  const worldPreviews = useMemo(
    () =>
      WORLD_PREVIEW_IDS.map((id) => WORLD_DESTINATIONS.find((d) => d.id === id)!).filter(Boolean),
    []
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !heroRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const primaryHref = state.profile ? '/hoc' : '/bat-dau';

  return (
    <div className="bg-world-canvas min-h-dvh text-foreground">
      {/* Compact Floating Portal Navigation */}
      <header className="sticky top-0 z-30 px-3 pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-6">
        <div className="world-glass mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full px-3 sm:h-16 sm:px-5">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/illustrations/mascot-ga-nang.webp"
              alt="Bé Gà Nắng Vần Vui"
              className="h-10 w-10 rounded-full object-cover ring-2 ring-white shadow-craft-sm"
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

          <Button asChild size="sm" variant="default" className="rounded-full px-4">
            <Link to={primaryHref}>
              <span>{state.profile ? 'Chơi tiếp' : 'Vào Ngôi Làng'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </header>

      {/* Hero Portal — Sunlit Storybook Gate */}
      <section ref={heroRef} className="relative overflow-hidden pb-12 pt-8 sm:pb-16 sm:pt-12">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full bg-honey-soft px-3.5 py-1.5 font-display text-xs font-extrabold text-honey-ink shadow-craft-sm">
              <Sparkles className="h-4 w-4 text-coral" />
              <span>Miễn phí · Không quảng cáo · Dành cho bé 3–6 tuổi</span>
            </div>

            <h1 className="hero-stagger mt-4 font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.3rem]">
              Ngôi làng đánh vần vui cho bé 3–6 tuổi
            </h1>

            <p className="hero-stagger mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Bé làm quen 29 chữ cái, ghép vần, nghe 6 dấu thanh và tập đọc thơ qua trò chơi sinh động — giọng đọc chuẩn hai miền Bắc – Nam, an toàn cho đôi mắt nhỏ.
            </p>

            <div className="hero-stagger mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" variant="default" className="min-h-14 rounded-2xl text-base">
                <Link to={primaryHref}>
                  <span>
                    {state.profile
                      ? `Chơi tiếp cùng bé ${state.profile.displayName}`
                      : 'Vào Ngôi Làng ngay'}
                  </span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-h-14 rounded-2xl text-base">
                <a href="#choi-thu">
                  <Sparkles className="h-5 w-5 text-coral" />
                  <span>Thử ghép 1 tiếng vui</span>
                </a>
              </Button>
            </div>

            <div className="hero-stagger mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ocean" /> Âm đầu Xanh
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-coral" /> Vần Đỏ san hô
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-honey" /> 6 Dấu thanh Vàng
              </span>
            </div>
          </div>

          {/* Focal Storybook Art Frame */}
          <div className="hero-stagger lg:col-span-6">
            <RelightCard3D className="rounded-[30px] bg-card p-2.5 shadow-craft-lg outline outline-1 -outline-offset-1 outline-black/10 sm:p-3">
              <div className="overflow-hidden rounded-[20px]">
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

      {/* Section 2: Compact Interactive Try-a-Word Toy */}
      <section id="choi-thu" className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-xl text-center">
          <Badge variant="ocean">Chơi thử ngay</Badge>
          <h2 className="mt-2.5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
            Thử ghép một tiếng thật vui
          </h2>
          <p className="mt-2 text-base text-muted-foreground">
            Chạm chọn chữ Xanh, chữ Đỏ và dấu thanh để nghe đánh vần từng nhịp.
          </p>
        </div>

        <div className="mt-7 space-y-5">
          <SyllableStage onset={onset} rime={rime} result={blend} />

          <div className="grid gap-4 md:grid-cols-3">
            <Card className="p-4">
              <p className="mb-3 font-display text-xs font-bold uppercase tracking-wider text-ocean-ink">
                1. Chọn Âm đầu (Xanh)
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
            </Card>

            <Card className="p-4">
              <p className="mb-3 font-display text-xs font-bold uppercase tracking-wider text-coral-ink">
                2. Chọn Vần (Đỏ san hô)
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
            </Card>

            <Card className="p-4">
              <p className="mb-3 font-display text-xs font-bold uppercase tracking-wider text-honey-ink">
                3. Chọn 6 Dấu thanh (Vàng)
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
            </Card>
          </div>
        </div>
      </section>

      {/* Section 3: 4 Visual World Landmarks Preview */}
      <section id="trong-lang" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <Badge variant="jade">Bên trong Ngôi Làng</Badge>
            <h2 className="mt-2.5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Mỗi góc nhỏ là một trò chơi vui
            </h2>
          </div>
          <Button asChild variant="outline" size="default" className="rounded-2xl">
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
                  'group flex flex-col overflow-hidden rounded-[26px] border bg-card p-2 shadow-craft-sm transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-craft-md active:scale-[0.98]',
                  styles.cardBorder
                )}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-muted">
                  <img
                    src={dest.artwork}
                    alt={dest.label}
                    loading="eager"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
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

      {/* Section 4: Concise Parent Reassurance Strip (Zero Tech Jargon) */}
      <section
        id="danh-cho-ba-me"
        className="border-y border-border/70 bg-card/65 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <Badge variant="default">Ba mẹ yên tâm</Badge>
            <h2 className="mt-2.5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Thiết kế riêng cho đôi mắt, đôi tay và tai nghe của bé 3–6 tuổi
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Card className="border border-border/65">
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-soft text-coral-ink">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-foreground">
                  Chữ nét đơn dễ đọc
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Dáng chữ <em>a</em> và <em>g</em> một tầng giống vở tập viết Lớp 1, dấu thanh lớn và thoáng giúp bé nhận mặt chữ dễ dàng.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border/65">
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ocean-soft text-ocean-ink">
                  <Volume2 className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-foreground">
                  Học theo đúng độ tuổi 3–6
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Hai nhịp học linh hoạt: 23 bài vui cho bé mới làm quen và 125 bài đầy đủ kèm thơ, câu đố giúp bé sẵn sàng vào Lớp 1, có giọng Bắc – Nam.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border/65">
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-bamboo-soft text-bamboo-ink">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-foreground">
                  An toàn, bảo vệ mắt bé
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Không quảng cáo, không hỏi email hay số điện thoại; có Cổng Ba Mẹ riêng và nhắc nghỉ mắt dịu nhẹ sau mỗi 15 phút.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Final Village Gate CTA */}
      <section className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-18">
        <img
          src="/illustrations/mascot-ga-nang.webp"
          alt="Bé Gà Nắng vẫy tay"
          className="mx-auto h-24 w-24 rounded-3xl object-cover shadow-craft-md outline outline-1 -outline-offset-1 outline-black/10"
        />
        <h2 className="mt-5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
          Cùng bé ghép tiếng đầu tiên trong 20 giây
        </h2>
        <p className="mx-auto mt-2.5 max-w-md text-base text-muted-foreground">
          Chọn tên gọi ở nhà, độ tuổi 3–6 và bạn thú đồng hành là bé có thể vào chơi ngay.
        </p>
        <div className="mt-7 flex justify-center">
          <Button asChild size="kid" variant="default">
            <Link to={primaryHref}>
              <span>Vào Ngôi Làng Vần Vui</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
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
