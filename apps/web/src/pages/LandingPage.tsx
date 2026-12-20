import { SgkAnchorBoard } from '@/components/phonics/SgkAnchorBoard';
import { SyllableStage } from '@/components/phonics/SyllableStage';
import { ToneContourChip } from '@/components/phonics/ToneContourChip';
import { RelightCard3D } from '@/components/three/RelightCard3D';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import {
  blendSyllable,
  DIGRAPH_CATALOG,
  findReadingPassageById,
  getRimeAudioKey,
  getSpellAudioKeyForWord,
  LETTER_CATALOG,
  spellSyllable,
  TONE_CATALOG,
  type ToneId,
} from '@vanvui/phonics-engine';
import gsap from 'gsap';
import { ArrowRight, BookOpen, BookOpenText, Box, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const ParallaxStoryStage = lazy(() =>
  import('@/components/three/ParallaxStoryStage').then((m) => ({ default: m.ParallaxStoryStage }))
);

const DEMO_ONSETS = ['b', 'c', 'm', 'gh', 'nh', 'tr'] as const;
const DEMO_RIMES = ['a', 'o', 'e', 'iêu', 'am', 'uôi'] as const;

const HERITAGE_P19_LADDERS = [
  {
    targetToken: 'iêu',
    phrase: 'cánh diều',
    syllable: 'diều',
    focusUnit: 'iêu',
    role: 'rime' as const,
    applicationWords: ['diều', 'chiếc chiếu', 'thiếu niên'],
  },
  {
    targetToken: 'yêu',
    phrase: 'yêu bé',
    syllable: 'yêu',
    focusUnit: 'yêu',
    role: 'rime' as const,
    illustrationKey: 'nha',
    applicationWords: ['yêu', 'yêu quý cha mẹ', 'kính yêu ông bà'],
  },
];

export function LandingPage() {
  const { state } = useAppStore();
  const heroRef = useRef<HTMLDivElement | null>(null);
  const [onset, setOnset] = useState<string>('b');
  const [rime, setRime] = useState<string>('o');
  const [tone, setTone] = useState<ToneId>('huyen');

  const blend = useMemo(() => blendSyllable(onset, rime, tone), [onset, rime, tone]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !heroRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const primaryHref = state.profile ? '/hoc' : '/bat-dau';

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/illustrations/mascot-ga-nang.webp"
              alt="Biểu tượng Bé Gà Nắng Vần Vui"
              className="h-10 w-10 rounded-xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
            />
            <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
              Vần Vui
            </span>
          </Link>

          <nav aria-label="Điều hướng trang chủ" className="hidden items-center gap-6 text-sm font-bold text-muted-foreground md:flex">
            <a href="#ban-ghep-van" className="hover:text-foreground transition-colors">
              Thử ghép vần
            </a>
            <Link to="/xuong-3d" className="hover:text-foreground transition-colors">
              Xưởng Gỗ 3D
            </Link>
            <a href="#phuong-phap" className="hover:text-foreground transition-colors">
              Phương pháp
            </a>
            <Link to="/tap-doc" className="hover:text-foreground transition-colors">
              Tập đọc & Câu đố
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button asChild size="sm" variant="default">
              <Link to={primaryHref}>
                <span>{state.profile ? 'Vào học ngay' : 'Bắt đầu miễn phí'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section — Sunlit Vietnamese Montessori Atelier */}
      <section ref={heroRef} className="relative overflow-hidden bg-paper-dots pb-16 pt-10 sm:pb-24 sm:pt-16">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full bg-honey-soft px-3.5 py-1.5 font-display text-xs font-bold text-honey-ink">
              <Sparkles className="h-4 w-4 text-coral" />
              <span>Thế Giới Đánh Vần 3D · 125 Bài · 153 Vần · 36 Bài Đọc</span>
            </div>

            <h1 className="hero-stagger mt-5 font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem]">
              Bé tập đánh vần Tiếng Việt thật tự nhiên trong thế giới 3D sống động
            </h1>

            <p className="hero-stagger mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Khám phá <strong className="text-foreground">Thế giới 3 lớp 2.5D Parallax, Biển Hoàng Hôn 8 lớp sóng &amp; 6 đồ chơi Blender 3D</strong> cùng 2 lộ trình linh hoạt: <strong className="text-foreground">Rút gọn 23 bài (3–5 tuổi)</strong> và <strong className="text-foreground">Toàn diện 125 bài + 36 Tập đọc + 8 Câu đố (5–7 tuổi)</strong> với giọng đọc song miền Bắc – Nam.
            </p>

            <div className="hero-stagger mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button asChild size="lg" variant="default" className="min-h-14 text-base">
                <Link to={primaryHref}>
                  <span>{state.profile ? `Tiếp tục cùng bé ${state.profile.displayName}` : 'Tạo hồ sơ cho bé'}</span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-h-14 text-base">
                <Link to="/xuong-3d">
                  <Box className="h-5 w-5 text-jade" />
                  <span>Khám phá Xưởng Gỗ 3D</span>
                </Link>
              </Button>
            </div>

            <div className="hero-stagger mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-ocean" /> Phụ âm Xanh
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-coral" /> Nguyên âm Đỏ san hô
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-honey" /> 6 Thanh điệu Vàng mật
              </span>
            </div>
          </div>

          {/* Focal Storybook Art Frame with MengTo Studio Relighting */}
          <div className="hero-stagger lg:col-span-6">
            <RelightCard3D className="rounded-[28px] bg-card p-3 shadow-craft-lg outline outline-1 -outline-offset-1 outline-black/10">
              <div className="overflow-hidden rounded-[20px]">
                <img
                  src="/illustrations/hero-village.webp"
                  alt="Không gian học đánh vần Montessori ấm áp với các khối chữ gỗ và khung cảnh làng quê Việt Nam"
                  loading="eager"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              {/* Floating Companion Callout */}
              <div className="mt-3 flex items-center gap-3.5 rounded-2xl bg-background/95 p-3.5 shadow-craft-sm">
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
                    “Chạm vào từng khối gỗ 3D bên dưới để nghe mình đánh vần chuẩn Tiếng Việt nhé!”
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void audioEngine.playPraise('welcome')}
                  aria-label="Nghe lời chào từ Bé Gà Nắng"
                  className="tile-tactile tile-honey-solid inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl cursor-pointer"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              </div>
            </RelightCard3D>
          </div>
        </div>
      </section>

      {/* Interactive 3-Plane 2.5D Parallax World + Syllable Demo right on Landing Page */}
      <section id="ban-ghep-van" className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="ocean">Thế giới 3 lớp 2.5D Parallax</Badge>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
            Khám Phá Làng Đánh Vần 3 Tầng Chiều Sâu
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Di chuột, cuộn trang hoặc kéo thanh <strong className="text-foreground">Góc nhìn 2.5D</strong> để ngắm cành hoa đào, cầu đỏ, chú chim và cánh buồm chuyển động tách lớp sống động — bấm từng nhãn từ để nghe đánh vần.
          </p>
        </div>

        <div className="mt-8 space-y-6">
          <Suspense
            fallback={
              <div className="flex aspect-[16/9] items-center justify-center rounded-[2rem] border border-border/80 bg-[#141a1d] font-display text-sm font-bold text-amber-200">
                Đang dựng không gian 3 lớp 2.5D Parallax...
              </div>
            }
          >
            <ParallaxStoryStage compact scrollDriven />
          </Suspense>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-secondary/40 px-4 py-3">
            <p className="text-xs font-bold text-muted-foreground sm:text-sm">
              Khám phá thêm <strong className="text-foreground">Soi 3 lớp trong suốt</strong>, <strong className="text-foreground">Biển Hoàng Hôn 3D</strong>, <strong className="text-foreground">Đình Làng Blender</strong> &amp; <strong className="text-foreground">6 Đồ Chơi 360°</strong>!
            </p>
            <Button asChild size="sm" variant="default" className="rounded-xl">
              <Link to="/xuong-3d">
                <Sparkles className="h-4 w-4" />
                <span>Mở Xưởng 3D Đầy Đủ</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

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
                3. Chọn 6 Thanh điệu (Vàng)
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

      {/* Interactive Syllable Ladder & Poetry Preview */}
      <section id="bac-thang-van" className="border-t border-border/70 bg-card/50 py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <Badge variant="jade">Bậc thang phân tích âm – vần trực quan</Badge>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
                Từ tiếng quen thuộc đến trải nghiệm chạm-nghe sống động
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
                Thử chạm trực tiếp vào bậc thang phân tích <strong className="text-foreground">cặp vần song sinh iêu / yêu</strong> và từng tiếng trong khổ thơ <em>Em yêu cô giáo</em> bên dưới.
              </p>
            </div>
            <Button asChild variant="outline" size="default" className="shrink-0">
              <Link to="/tap-doc">
                <BookOpenText className="h-4 w-4 text-jade" />
                <span>Mở Góc Tập Đọc & Câu Đố</span>
              </Link>
            </Button>
          </div>

          <div className="mt-8">
            <SgkAnchorBoard
              title="Cặp vần song sinh iêu / yêu"
              sgkBadge="Chặng 5 · Vần đôi iêu / yêu"
              ladders={HERITAGE_P19_LADDERS}
              applicationWords={['diều', 'yêu', 'viết', 'chiều', 'điều']}
              poemExcerpt={(() => {
                const p = findReadingPassageById('em-yeu-co-giao');
                return p
                  ? { title: p.title, lines: p.lines, targetRimes: p.targetRimes, audioKey: p.audioKey }
                  : undefined;
              })()}
              compact
            />
          </div>
        </div>
      </section>

      {/* Pedagogical Craft Pillars (Asymmetric editorial rhythm, zero fake proof) */}
      <section id="phuong-phap" className="border-y border-border/70 bg-muted/45 py-16 sm:py-22">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge variant="default">Nền tảng sư phạm</Badge>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Được thiết kế riêng cho đôi mắt, đôi tay và tai nghe của trẻ 3–6 tuổi
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <Card className="border border-border/60">
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-soft text-coral-ink">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-foreground">
                  Chữ viết nét đơn chuẩn tiền tiểu học
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Sử dụng bộ chữ <strong className="text-foreground">Playpen Sans</strong> và <strong className="text-foreground">Andika</strong> với chữ <em>a</em> và <em>g</em> một tầng khớp vở tập viết lớp 1, dấu thanh chồng tầng thoáng rõ không bao giờ bị cắt.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border/60">
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ocean-soft text-ocean-ink">
                  <Volume2 className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-foreground">
                  Trọn bộ 153 vần & 36 bài Tập đọc
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Hỗ trợ đầy đủ 29 chữ cái, 11 phụ âm ghép, trọn 153 vần (gồm cả 18 vần mở rộng có âm đệm o/u), 36 bài Tập đọc theo 7 chủ đề, 8 câu đố dân gian và 6 bộ Chính tả với giọng đọc song miền Bắc – Nam.
                </p>
              </CardContent>
            </Card>

            <Card id="an-toan" className="border border-border/60">
              <CardContent className="p-6">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-bamboo-soft text-bamboo-ink">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-foreground">
                  An toàn, không quảng cáo, bảo vệ mắt bé
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Không thu thập email hay số điện thoại; đồng bộ bằng Mã gia đình ẩn danh, có Cổng Ba Mẹ và nhắc nghỉ mắt nhẹ nhàng sau 15 phút mỗi ngày.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Final CTA & Honest Footer */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <img
          src="/illustrations/mascot-ga-nang.webp"
          alt="Bé Gà Nắng vẫy tay"
          className="mx-auto h-24 w-24 rounded-3xl object-cover shadow-craft-md outline outline-1 -outline-offset-1 outline-black/10"
        />
        <h2 className="mt-5 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
          Cùng bé khám phá tiếng đầu tiên trong 20 giây
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-base text-muted-foreground">
          Không cần tạo tài khoản phức tạp. Chọn tên gọi ở nhà, độ tuổi 3–6 và bạn đồng hành để bắt đầu hành trình đánh vần ngay.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="kid" variant="default">
            <Link to={primaryHref}>
              <span>Vào Ngôi Làng Đánh Vần</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border/70 bg-card/70 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs font-semibold text-muted-foreground sm:flex-row sm:px-6">
          <p>Vần Vui — Xưởng Gỗ Đánh Vần Tiếng Việt 3D cho bé 3–6 tuổi.</p>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
            <Link to="/hoc" className="inline-flex min-h-11 items-center rounded-xl px-2.5 hover:bg-muted hover:text-foreground">
              Lộ trình 6 chặng
            </Link>
            <Link to="/tap-doc" className="inline-flex min-h-11 items-center rounded-xl px-2.5 hover:bg-muted hover:text-foreground">
              Tập đọc & Câu đố
            </Link>
            <Link to="/ghep-van" className="inline-flex min-h-11 items-center rounded-xl px-2.5 hover:bg-muted hover:text-foreground">
              Bàn Ghép Vần
            </Link>
            <Link to="/thanh-dieu" className="inline-flex min-h-11 items-center rounded-xl px-2.5 hover:bg-muted hover:text-foreground">
              6 Thanh điệu
            </Link>
            <Link to="/kho-chu" className="inline-flex min-h-11 items-center rounded-xl px-2.5 hover:bg-muted hover:text-foreground">
              Kho chữ & vần
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
