import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import { Eye, Layers, MoveHorizontal, Sparkles, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export type ParallaxLayerFilter = 'all' | 'scene' | 'mid' | 'near';

export interface ParallaxHotspot {
  word: string;
  label: string;
  hint: string;
  plane: 'scene' | 'mid' | 'near';
  xPct: number;
  yPct: number;
}

export interface ParallaxSceneSpec {
  id: 's1' | 's2' | 's3';
  shortTitle: string;
  title: string;
  coverWord: string;
  coverPosClass: string;
  coverColorClass: string;
  coverVeil?: string;
  sceneSrc: string;
  midSrc: string;
  nearSrc: string;
  midBaseOffset?: [number, number];
  nearBaseOffset?: [number, number];
  hotspots: readonly ParallaxHotspot[];
}

const PARALLAX_SCENES: readonly ParallaxSceneSpec[] = [
  {
    id: 's1',
    shortTitle: 'Làng Xuân',
    title: 'Làng Đánh Vần Mùa Xuân',
    coverWord: 'VẦN VUI',
    coverPosClass: 'left-[60%] top-[16%] -translate-x-1/2',
    coverColorClass: 'text-[#2c1e16]/90',
    sceneSrc: '/3d/parallax/s1-scene.webp',
    midSrc: '/3d/parallax/s1-mid.webp',
    nearSrc: '/3d/parallax/s1-near.webp',
    midBaseOffset: [0, 0],
    nearBaseOffset: [0, 0],
    hotspots: [
      { word: 'nhà', label: 'Đình gỗ', hint: 'Ngôi đình gỗ mái ngói cong ấm áp bên dòng suối.', plane: 'scene', xPct: 37, yPct: 58 },
      { word: 'suối', label: 'Suối xanh', hint: 'Dòng suối trong vắt thấy rõ từng viên cuội.', plane: 'scene', xPct: 34, yPct: 86 },
      { word: 'chim', label: 'Chim nhỏ', hint: 'Chú chim xanh đậu trên thành cầu cất tiếng hót.', plane: 'mid', xPct: 68, yPct: 60 },
      { word: 'cầu', label: 'Cầu đỏ', hint: 'Cây cầu gỗ sơn son uốn cong bắc qua suối.', plane: 'mid', xPct: 75, yPct: 82 },
      { word: 'bướm', label: 'Bướm vàng', hint: 'Chú bướm vàng rập rờn bên cành hoa đào hồng.', plane: 'near', xPct: 31, yPct: 34 },
      { word: 'đèn', label: 'Đèn lồng', hint: 'Chiếc đèn lồng giấy tỏa sáng ấm trên cành đào.', plane: 'near', xPct: 20, yPct: 41 },
    ],
  },
  {
    id: 's2',
    shortTitle: 'Xưởng Đồ Chơi',
    title: 'Xưởng Đồ Chơi Thủ Công',
    coverWord: 'ĐỒ CHƠI',
    coverPosClass: 'left-[53%] top-[17%] -translate-x-1/2',
    coverColorClass: 'text-[#fff7e4]',
    coverVeil: 'radial-gradient(closest-side, rgba(38, 22, 10, 0.52), rgba(38, 22, 10, 0))',
    sceneSrc: '/3d/parallax/s2-scene.webp',
    midSrc: '/3d/parallax/s2-mid.webp',
    nearSrc: '/3d/parallax/s2-near.webp',
    midBaseOffset: [-2.2, 0],
    nearBaseOffset: [2.8, 0],
    hotspots: [
      { word: 'chuông', label: 'Chuông đồng', hint: 'Quả chuông đồng cổ chạm khắc treo trên giá gỗ.', plane: 'mid', xPct: 16, yPct: 62 },
      { word: 'đèn', label: 'Đèn ông sao', hint: 'Đèn ông sao năm cánh tỏa ánh sáng vàng ấm.', plane: 'mid', xPct: 38, yPct: 58 },
      { word: 'trống', label: 'Trống hội', hint: 'Trống hội sơn đỏ viền đinh đồng rộn ràng.', plane: 'mid', xPct: 58, yPct: 75 },
      { word: 'chong', label: 'Chong chóng', hint: 'Chong chóng bốn cánh sơn mài xoay tít trong gió.', plane: 'near', xPct: 73, yPct: 40 },
      { word: 'thuyền', label: 'Thuyền gỗ', hint: 'Thuyền gỗ có mui tre và cánh buồm vải căng.', plane: 'near', xPct: 86, yPct: 76 },
    ],
  },
  {
    id: 's3',
    shortTitle: 'Vịnh Trăng',
    title: 'Vịnh Trăng & Thuyền Đèn Lồng',
    coverWord: 'TRĂNG SAO',
    coverPosClass: 'left-[48%] top-[16%] -translate-x-1/2',
    coverColorClass: 'text-[#ffe8ad]',
    sceneSrc: '/3d/parallax/s3-scene.webp',
    midSrc: '/3d/parallax/s3-mid.webp',
    nearSrc: '/3d/parallax/s3-near.webp',
    midBaseOffset: [0, 0],
    nearBaseOffset: [0, 0],
    hotspots: [
      { word: 'trăng', label: 'Trăng khuyết', hint: 'Vầng trăng khuyết sáng dịu trên bầu trời đêm.', plane: 'scene', xPct: 85, yPct: 15 },
      { word: 'núi', label: 'Đảo đá', hint: 'Những ngọn núi đá vôi sừng sững giữa vịnh xanh.', plane: 'scene', xPct: 14, yPct: 46 },
      { word: 'buồm', label: 'Cánh buồm', hint: 'Hai cánh buồm no gió đưa thuyền lướt êm.', plane: 'mid', xPct: 36, yPct: 51 },
      { word: 'thuyền', label: 'Thuyền buồm', hint: 'Thuyền gỗ thắp đèn lồng lướt qua vịnh đêm.', plane: 'mid', xPct: 36, yPct: 79 },
      { word: 'đèn', label: 'Đèn lồng', hint: 'Đèn lồng gỗ treo góc mái tỏa ánh vàng dịu.', plane: 'near', xPct: 82, yPct: 26 },
      { word: 'sen', label: 'Hoa đăng', hint: 'Những bông hoa đăng hồng vàng trôi lấp lánh.', plane: 'near', xPct: 75, yPct: 86 },
    ],
  },
];

interface ParallaxStoryStageProps {
  compact?: boolean;
  scrollDriven?: boolean;
  className?: string;
}

export function ParallaxStoryStage({
  compact = false,
  scrollDriven = false,
  className = '',
}: ParallaxStoryStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneLayerRef = useRef<HTMLDivElement | null>(null);
  const titleLayerRef = useRef<HTMLDivElement | null>(null);
  const midLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);
  const spotRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [sceneId, setSceneId] = useState<ParallaxSceneSpec['id']>('s1');
  const [layerFilter, setLayerFilter] = useState<ParallaxLayerFilter>('all');
  const [dofBokeh, setDofBokeh] = useState<boolean>(false);
  const [sliderX, setSliderX] = useState<number>(0);

  const activeScene = PARALLAX_SCENES.find((s) => s.id === sceneId) ?? PARALLAX_SCENES[0]!;
  const [activeSpot, setActiveSpot] = useState<ParallaxHotspot>(activeScene.hotspots[0]!);

  useEffect(() => {
    setActiveSpot(activeScene.hotspots[0]!);
  }, [activeScene]);

  const targetRef = useRef({ x: 0, y: 0, scroll: 0 });
  const currentRef = useRef({ x: 0, y: 0, scroll: 0 });
  const activeSceneRef = useRef(activeScene);
  activeSceneRef.current = activeScene;

  const speakSpot = useCallback((spot: ParallaxHotspot) => {
    setActiveSpot(spot);
    audioEngine.playSparklePop();
    const sp = spellSyllable(spot.word);
    const clipKey = getSpellAudioKeyForWord(spot.word);
    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
  }, []);

  // Smooth 60fps damped 3-plane parallax + optional scroll depth choreography
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let lastMs = 0;
    let visible = true;
    let disposed = false;

    function applyTransforms(px: number, py: number, sc: number) {
      const spec = activeSceneRef.current;
      const [midOx, midOy] = spec.midBaseOffset ?? [0, 0];
      const [nearOx, nearOy] = spec.nearBaseOffset ?? [0, 0];

      // Distinct depth plane velocities following `nano-banana-parallax`
      const sx = px * 1.1;
      const sy = py * 0.85;
      const sScale = 1.07 + sc * 0.035;

      const tx = px * 2.0;
      const ty = py * 1.3 - sc * 3.5;

      const mx = midOx + px * 3.1;
      const my = midOy + py * 2.0 - sc * 2.0;
      const mScale = 1.07 + sc * 0.05;

      // Near-lens foreground moves in OPPOSING direction for unmistakable 2.5D parallax
      const nx = nearOx - px * 4.8;
      const ny = nearOy - py * 2.8 - sc * 3.2;
      const nScale = 1.08 + sc * 0.08;

      if (sceneLayerRef.current) {
        sceneLayerRef.current.style.transform = `translate3d(${sx.toFixed(2)}%, ${sy.toFixed(2)}%, 0) scale(${sScale.toFixed(3)})`;
      }
      if (titleLayerRef.current) {
        titleLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0)`;
      }
      if (midLayerRef.current) {
        midLayerRef.current.style.transform = `translate3d(${mx.toFixed(2)}%, ${my.toFixed(2)}%, 0) scale(${mScale.toFixed(3)})`;
      }
      if (nearLayerRef.current) {
        nearLayerRef.current.style.transform = `translate3d(${nx.toFixed(2)}%, ${ny.toFixed(2)}%, 0) scale(${nScale.toFixed(3)})`;
      }

      // Depth-synchronize every phonetic hotspot with its physical layer
      spec.hotspots.forEach((spot, idx) => {
        const btn = spotRefs.current[idx];
        if (!btn) return;
        const dx = spot.plane === 'scene' ? sx : spot.plane === 'mid' ? mx : nx;
        const dy = spot.plane === 'scene' ? sy : spot.plane === 'mid' ? my : ny;
        btn.style.transform = `translate3d(calc(-50% + ${(dx * 6).toFixed(1)}px), calc(-50% + ${(dy * 4).toFixed(1)}px), 0)`;
      });
    }

    function tick(nowMs: number) {
      rafId = 0;
      if (disposed || !visible || document.hidden) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - (lastMs || nowMs)) / 1000));
      lastMs = nowMs;

      if (reduced.matches) {
        applyTransforms(0, 0, 0);
        return;
      }

      const k = 1 - Math.exp(-7.5 * dt);
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.x += (tgt.x - cur.x) * k;
      cur.y += (tgt.y - cur.y) * k;
      cur.scroll += (tgt.scroll - cur.scroll) * k;

      applyTransforms(cur.x, cur.y, cur.scroll);

      const unsettled =
        Math.abs(tgt.x - cur.x) > 0.002 ||
        Math.abs(tgt.y - cur.y) > 0.002 ||
        Math.abs(tgt.scroll - cur.scroll) > 0.002;
      if (unsettled) wake();
    }

    function wake() {
      if (disposed || rafId || !visible || document.hidden) return;
      rafId = window.requestAnimationFrame(tick);
    }

    const onScroll = () => {
      if (!scrollDriven || !containerRef.current) return;
      const r = containerRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const prog = Math.max(0, Math.min(1, (vh * 0.65 - r.top) / Math.max(240, vh * 0.9)));
      targetRef.current.scroll = prog;
      wake();
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible) {
          onScroll();
          wake();
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 },
    );
    if (containerRef.current) io.observe(containerRef.current);

    if (scrollDriven) {
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Immediate resting frame on mount
    applyTransforms(currentRef.current.x, currentRef.current.y, currentRef.current.scroll);
    wake();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
      if (scrollDriven) window.removeEventListener('scroll', onScroll);
    };
  }, [scrollDriven, sceneId]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'touch') return;
    const el = containerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetRef.current.x = Math.max(-1, Math.min(1, nx));
    targetRef.current.y = Math.max(-1, Math.min(1, ny));
    setSliderX(Math.round(nx * 100));
    // Wake animation smoothly
    window.dispatchEvent(new Event('scroll'));
  }

  function handlePointerLeave() {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
    setSliderX(0);
    window.dispatchEvent(new Event('scroll'));
  }

  function handleSliderChange(val: number) {
    setSliderX(val);
    targetRef.current.x = val / 100;
    targetRef.current.y = 0;
    const cur = currentRef.current;
    cur.x = val / 100;
    window.dispatchEvent(new Event('scroll'));
    // Immediate direct sync for crisp keyboard/touch scrubbing
    const spec = activeScene;
    const [midOx, midOy] = spec.midBaseOffset ?? [0, 0];
    const [nearOx, nearOy] = spec.nearBaseOffset ?? [0, 0];
    const px = val / 100;
    if (sceneLayerRef.current) {
      sceneLayerRef.current.style.transform = `translate3d(${(px * 1.1).toFixed(2)}%, 0%, 0) scale(1.07)`;
    }
    if (titleLayerRef.current) {
      titleLayerRef.current.style.transform = `translate3d(${(px * 2.0).toFixed(2)}%, 0%, 0)`;
    }
    if (midLayerRef.current) {
      midLayerRef.current.style.transform = `translate3d(${(midOx + px * 3.1).toFixed(2)}%, ${midOy}%, 0) scale(1.07)`;
    }
    if (nearLayerRef.current) {
      nearLayerRef.current.style.transform = `translate3d(${(nearOx - px * 4.8).toFixed(2)}%, ${nearOy}%, 0) scale(1.08)`;
    }
  }

  const showScene = layerFilter === 'all' || layerFilter === 'scene';
  const showMid = layerFilter === 'all' || layerFilter === 'mid';
  const showNear = layerFilter === 'all' || layerFilter === 'near';

  return (
    <div
      className={`overflow-hidden rounded-[2rem] border border-border/80 bg-[#141a1d] text-white shadow-craft-lg ${className}`}
    >
      {/* Top Scene Switcher + 3-Layer Depth Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#182024] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PARALLAX_SCENES.map((s) => {
            const active = s.id === sceneId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  audioEngine.playWoodTap(520);
                  setSceneId(s.id);
                  setLayerFilter('all');
                }}
                aria-pressed={active}
                className={`min-h-9 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? 'bg-amber-300 text-slate-950 shadow-sm'
                    : 'bg-white/10 text-white/90 hover:bg-white/20'
                }`}
              >
                {s.shortTitle}
              </button>
            );
          })}
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-black/30 p-1">
              <Layers className="ml-2 mr-1 hidden h-3.5 w-3.5 text-amber-200 sm:block" />
              {(
                [
                  { id: 'all', label: 'Cả 3 lớp' },
                  { id: 'scene', label: 'Nền xa' },
                  { id: 'mid', label: 'Lớp giữa' },
                  { id: 'near', label: 'Tiền cảnh' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playWoodTap(480);
                    setLayerFilter(m.id);
                  }}
                  aria-pressed={layerFilter === m.id}
                  className={`min-h-9 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    layerFilter === m.id
                      ? 'bg-white text-slate-950'
                      : 'text-white/80 hover:bg-white/15'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.playWoodTap(460);
                setDofBokeh((v) => !v);
              }}
              aria-pressed={dofBokeh}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                dofBokeh
                  ? 'border-teal-200 bg-teal-200 text-slate-950'
                  : 'border-white/20 bg-white/8 text-white/85 hover:bg-white/15'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Xóa phông</span>
            </button>
          </div>
        )}
      </div>

      {/* Shared 16:9 Multi-Plane 2.5D Elastic Overscan Stage */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative aspect-[16/9] w-full select-none overflow-hidden touch-pan-y"
        style={{
          background:
            layerFilter === 'all' || layerFilter === 'scene'
              ? '#0e1418'
              : 'repeating-conic-gradient(#1c252f 0% 25%, #273340 0% 50%) 50% / 28px 28px',
        }}
        role="application"
        aria-label={`${activeScene.title} — Không gian 3 lớp 2.5D Parallax tương tác`}
      >
        {/* PLANE 1: z-scene (Opaque Background World) */}
        <div
          ref={sceneLayerRef}
          className="pointer-events-none absolute inset-0 z-10 will-change-transform"
          style={{ opacity: showScene ? 1 : 0, transition: 'opacity 260ms ease' }}
        >
          <img
            src={activeScene.sceneSrc}
            alt={activeScene.title}
            loading="eager"
            className="block h-full w-full object-cover"
          />
        </div>

        {/* PLANE 2: Monumental Z-Sandwiched Typography (Behind z-mid & z-near, in front of z-scene!) */}
        {layerFilter === 'all' && (
          <div
            ref={titleLayerRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 will-change-transform"
          >
            <div
              className={`absolute whitespace-nowrap font-display font-extrabold tracking-tight ${activeScene.coverPosClass} ${activeScene.coverColorClass}`}
              style={{
                fontSize: 'clamp(2.2rem, min(8.4vw, 13dvh), 6.2rem)',
                lineHeight: 0.95,
              }}
            >
              {activeScene.coverVeil && (
                <span
                  className="pointer-events-none absolute -inset-x-10 -inset-y-6 -z-10"
                  style={{ background: activeScene.coverVeil }}
                />
              )}
              {activeScene.coverWord}
            </div>
          </div>
        )}

        {/* PLANE 3: z-mid (Native RGBA Midground Grounded Subject) */}
        <div
          ref={midLayerRef}
          className="pointer-events-none absolute inset-0 z-30 will-change-transform"
          style={{ opacity: showMid ? 1 : 0, transition: 'opacity 260ms ease' }}
        >
          <img
            src={activeScene.midSrc}
            alt=""
            aria-hidden="true"
            loading="eager"
            className="block h-full w-full object-cover"
          />
        </div>

        {/* PLANE 4: z-near (Native RGBA Near-Lens Foreground Frame — Opposing Parallax + Optional Bokeh) */}
        <div
          ref={nearLayerRef}
          className="pointer-events-none absolute inset-0 z-40 will-change-transform"
          style={{
            opacity: showNear ? 1 : 0,
            filter: dofBokeh ? 'blur(1.4px)' : 'none',
            transition: 'opacity 260ms ease, filter 260ms ease',
          }}
        >
          <img
            src={activeScene.nearSrc}
            alt=""
            aria-hidden="true"
            loading="eager"
            className="block h-full w-full object-cover"
          />
        </div>

        {/* PLANE 5: Depth-Synchronized Interactive Vbee Phonetic Hotspots */}
        {layerFilter === 'all' &&
          activeScene.hotspots.map((spot, idx) => {
            const isSel = activeSpot.word === spot.word;
            return (
              <button
                key={`${activeScene.id}-${spot.word}`}
                ref={(el) => {
                  spotRefs.current[idx] = el;
                }}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakSpot(spot);
                }}
                style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                aria-label={`Nghe đánh vần tiếng ${spot.word} (${spot.label})`}
                className={`absolute z-50 hidden min-h-9 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold shadow-lg backdrop-blur-md transition-colors hover:scale-105 sm:inline-flex ${
                  isSel
                    ? 'border-amber-200 bg-amber-300/95 text-slate-950 ring-4 ring-amber-300/35'
                    : 'border-white/55 bg-slate-950/74 text-white hover:border-amber-200 hover:bg-slate-900/92'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
                <span>{spot.word}</span>
              </button>
            );
          })}
      </div>

      {/* Mobile Clean Phonetic Word Pill Strip (< sm keeps the 16:9 2.5D artwork 100% uncluttered!) */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 bg-[#172126] px-4 py-2.5 sm:hidden">
        {activeScene.hotspots.map((spot) => {
          const isSel = activeSpot.word === spot.word;
          return (
            <button
              key={`mob-${activeScene.id}-${spot.word}`}
              type="button"
              onClick={() => speakSpot(spot)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                isSel
                  ? 'border-amber-300 bg-amber-300 text-slate-950'
                  : 'border-white/15 bg-white/10 text-white/90'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{spot.word}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom Interactive Word Callout + Mobile/Keyboard 2.5D Angle Slider */}
      <div className="flex flex-col gap-3 border-t border-white/10 bg-[#141c20] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => speakSpot(activeSpot)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-300 text-slate-950 shadow transition hover:scale-105"
            aria-label={`Đọc lại tiếng ${activeSpot.word}`}
          >
            <Volume2 className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display text-xl font-extrabold text-amber-200">
                {activeSpot.word}
              </span>
              <span className="text-xs font-bold text-white/75">({activeSpot.label})</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                <Sparkles className="h-3 w-3" /> 3 Lớp 2.5D Parallax
              </span>
            </div>
            <p className="truncate text-xs text-slate-300">{activeSpot.hint}</p>
          </div>
        </div>

        <label className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-amber-100">
          <MoveHorizontal className="h-4 w-4 shrink-0 text-amber-300" />
          <span className="whitespace-nowrap">Góc nhìn 2.5D</span>
          <input
            type="range"
            min={-100}
            max={100}
            value={sliderX}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            className="h-9 w-24 cursor-pointer accent-amber-300 sm:w-28"
            aria-label="Di chuyển góc nhìn 3 lớp 2.5D Parallax"
          />
        </label>
      </div>
    </div>
  );
}
