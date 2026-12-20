import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import {
  CloudRain,
  Eye,
  Layers,
  MoveHorizontal,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  Wind,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  LivingBookAtmosphere,
  LivingBookHotspot,
  LivingBookPageManifest,
} from '@/data/livingBookPages';

export type LivingLayerFilter = 'all' | 'scene' | 'mid' | 'near';

interface LivingBookPageStageProps {
  page: LivingBookPageManifest;
  /** Bidirectional sync: when user taps a word in the poem below, pans & pulses matching hotspot */
  highlightedWord?: string | null;
  /** Runs gentle story camera drift across narrationCues while full passage audio is playing */
  narrationActive?: boolean;
  /** Pedagogical Focus Dimming: reduces parallax amplitude to 35% during active phoneme-hunt reading */
  calmFocusMode?: boolean;
  /** Bidirectional sync: when user taps a hotspot on the 2.5D stage, selects word in the poem below */
  onSelectWord?: (word: string) => void;
  className?: string;
}

const ATMOSPHERE_ITEMS = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  leftPct: ((i * 37 + 9) % 92) + 4,
  topPct: ((i * 29 + 7) % 74) + 8,
  delaySec: -((i * 1.13) % 6.5),
  durSec: 4.2 + (i % 5) * 0.9,
  rainDurSec: 1.05 + (i % 4) * 0.24,
  sizePx: 6 + (i % 4) * 2,
}));

function AtmosphereOverlay({ kind }: { kind: LivingBookAtmosphere }) {
  if (kind === 'none') return null;

  if (kind === 'sunbeams') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[42] overflow-hidden">
        <div
          className="vv-sunbeam absolute -top-16 left-[12%] h-[135%] w-[24%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255, 240, 185, 0.36) 0%, rgba(255, 240, 185, 0.08) 55%, rgba(255, 240, 185, 0) 100%)',
          }}
        />
        <div
          className="vv-sunbeam absolute -top-20 left-[44%] h-[135%] w-[18%]"
          style={{
            animationDelay: '-3.2s',
            background:
              'linear-gradient(180deg, rgba(255, 244, 200, 0.28) 0%, rgba(255, 244, 200, 0.06) 50%, rgba(255, 244, 200, 0) 100%)',
          }}
        />
        {ATMOSPHERE_ITEMS.slice(0, 8).map((p) => (
          <span
            key={p.id}
            className="vv-firefly absolute rounded-full bg-amber-100/80 blur-[0.5px]"
            style={
              {
                left: `${p.leftPct}%`,
                top: `${p.topPct}%`,
                width: `${Math.max(3, p.sizePx - 3)}px`,
                height: `${Math.max(3, p.sizePx - 3)}px`,
                '--dur': `${p.durSec + 1.5}s`,
                '--delay': `${p.delaySec}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    );
  }

  if (kind === 'petals') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[42] overflow-hidden">
        {ATMOSPHERE_ITEMS.slice(0, 10).map((p) => (
          <span
            key={p.id}
            className="vv-petal absolute rounded-[65%_35%_70%_30%] bg-amber-50/90 shadow-sm"
            style={
              {
                left: `${p.leftPct}%`,
                top: '-6%',
                width: `${p.sizePx + 2}px`,
                height: `${Math.max(5, p.sizePx - 2)}px`,
                '--dur': `${p.durSec + 2.4}s`,
                '--delay': `${p.delaySec}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    );
  }

  if (kind === 'rain') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[42] overflow-hidden">
        {ATMOSPHERE_ITEMS.map((p) => (
          <span
            key={p.id}
            className="vv-rain absolute w-[1.5px] rounded-full bg-gradient-to-b from-white/0 via-amber-100/75 to-white/10"
            style={
              {
                left: `${p.leftPct}%`,
                top: '-12%',
                height: `${24 + (p.id % 3) * 10}px`,
                '--dur': `${p.rainDurSec}s`,
                '--delay': `${p.delaySec}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    );
  }

  // fireflies (moonlit night)
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[42] overflow-hidden">
      {ATMOSPHERE_ITEMS.slice(0, 11).map((p) => (
        <span
          key={p.id}
          className="vv-firefly absolute rounded-full bg-amber-200"
          style={
            {
              left: `${p.leftPct}%`,
              top: `${p.topPct}%`,
              width: `${Math.max(4, p.sizePx - 2)}px`,
              height: `${Math.max(4, p.sizePx - 2)}px`,
              boxShadow: '0 0 10px 3px rgba(253, 224, 128, 0.78)',
              '--dur': `${p.durSec}s`,
              '--delay': `${p.delaySec}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Unified 2.5D Living Picture-Book Stage (supports both Track B Bespoke 3-Plane
 * and Track A Auto-Decomposed single-image book pages via LivingBookPageManifest).
 */
export function LivingBookPageStage({
  page,
  highlightedWord = null,
  narrationActive = false,
  calmFocusMode = false,
  onSelectWord,
  className = '',
}: LivingBookPageStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneLayerRef = useRef<HTMLDivElement | null>(null);
  const titleLayerRef = useRef<HTMLDivElement | null>(null);
  const midLayerRef = useRef<HTMLDivElement | null>(null);
  const nearLayerRef = useRef<HTMLDivElement | null>(null);
  const relightLayerRef = useRef<HTMLDivElement | null>(null);
  const spotRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [layerFilter, setLayerFilter] = useState<LivingLayerFilter>('all');
  const [dofBokeh, setDofBokeh] = useState(false);
  const [showAtmosphere, setShowAtmosphere] = useState(true);
  const [relightOn, setRelightOn] = useState(Boolean(page.relightPreset?.enabled));
  const [showControls, setShowControls] = useState(false);
  const [sliderX, setSliderX] = useState(0);
  const [activeSpot, setActiveSpot] = useState<LivingBookHotspot>(page.hotspots[0]!);

  const targetRef = useRef({ x: 0, y: 0, lx: 50, ly: 35 });
  const currentRef = useRef({ x: 0, y: 0, lx: 50, ly: 35 });
  const pageRef = useRef(page);
  pageRef.current = page;
  const calmRef = useRef(calmFocusMode);
  calmRef.current = calmFocusMode;
  const wakeRef = useRef<() => void>(() => {});

  // Reset controls cleanly whenever page changes
  useEffect(() => {
    setLayerFilter('all');
    setDofBokeh(false);
    setShowAtmosphere(true);
    setRelightOn(Boolean(page.relightPreset?.enabled));
    setSliderX(0);
    setActiveSpot(page.hotspots[0]!);
    targetRef.current = { x: 0, y: 0, lx: 50, ly: 35 };
    currentRef.current = { x: 0, y: 0, lx: 50, ly: 35 };
    wakeRef.current();
  }, [page]);

  // Poem -> 2.5D World bidirectional sync: pan smoothly toward highlighted word's hotspot!
  const matchedSpot = useMemo(() => {
    if (!highlightedWord) return null;
    const norm = highlightedWord.normalize('NFC').trim().toLowerCase();
    return (
      page.hotspots.find((h) => h.word.normalize('NFC').toLowerCase() === norm) ?? null
    );
  }, [highlightedWord, page.hotspots]);

  useEffect(() => {
    if (!matchedSpot) return;
    setActiveSpot(matchedSpot);
    const panX = Math.max(-0.85, Math.min(0.85, ((matchedSpot.xPct - 50) / 50) * 0.72));
    const panY = Math.max(-0.5, Math.min(0.5, ((matchedSpot.yPct - 50) / 50) * 0.45));
    targetRef.current.x = panX;
    targetRef.current.y = panY;
    targetRef.current.lx = matchedSpot.xPct;
    targetRef.current.ly = matchedSpot.yPct;
    setSliderX(Math.round(panX * 100));
    wakeRef.current();
  }, [matchedSpot]);

  // Story Camera Choreography while full passage narration is active
  useEffect(() => {
    if (!narrationActive || !page.narrationCues || page.narrationCues.length === 0) return;
    let step = 0;
    const cues = page.narrationCues;
    const applyCue = () => {
      const cue = cues[step % cues.length]!;
      targetRef.current.x = cue.targetX;
      targetRef.current.y = cue.targetY ?? 0;
      setSliderX(Math.round(cue.targetX * 100));
      if (cue.focusWord) {
        const found = page.hotspots.find((h) => h.word === cue.focusWord);
        if (found) setActiveSpot(found);
      }
      wakeRef.current();
      step += 1;
    };
    applyCue();
    const timer = window.setInterval(applyCue, 2800);
    return () => window.clearInterval(timer);
  }, [narrationActive, page]);

  // 2.5D World -> Poem bidirectional sync + Vbee audio playback
  const speakSpot = useCallback(
    (spot: LivingBookHotspot) => {
      setActiveSpot(spot);
      const panX = Math.max(-0.85, Math.min(0.85, ((spot.xPct - 50) / 50) * 0.65));
      targetRef.current.x = panX;
      targetRef.current.lx = spot.xPct;
      targetRef.current.ly = spot.yPct;
      setSliderX(Math.round(panX * 100));
      wakeRef.current();

      if (onSelectWord) {
        onSelectWord(spot.word);
      } else {
        audioEngine.playSparklePop();
        const sp = spellSyllable(spot.word);
        const clipKey = getSpellAudioKeyForWord(spot.word);
        void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
      }
    },
    [onSelectWord],
  );

  // Smooth 60fps damped 4-plane parallax engine (IntersectionObserver auto-pause)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let lastMs = 0;
    let visible = true;
    let disposed = false;

    function applyTransforms(px: number, py: number, lx: number, ly: number) {
      const spec = pageRef.current;
      const amp = calmRef.current ? 0.35 : 1.0;
      const epx = px * amp;
      const epy = py * amp;
      const [midOx, midOy] = spec.midBaseOffset ?? [0, 0];
      const [nearOx, nearOy] = spec.nearBaseOffset ?? [0, 0];

      const isMultiPlane = Boolean(spec.midSrc || spec.nearSrc || spec.actorOverlay);

      const sx = isMultiPlane ? epx * 1.1 : epx * 2.4;
      const sy = isMultiPlane ? epy * 0.8 : epy * 1.35;
      const tx = isMultiPlane ? epx * 2.0 : epx * 3.6;
      const ty = isMultiPlane ? epy * 1.25 : epy * 2.0;
      const mx = midOx + epx * 2.6;
      const my = midOy + epy * 1.6;
      const nx = nearOx - epx * 3.4;
      const ny = nearOy - epy * 2.1;

      if (sceneLayerRef.current) {
        sceneLayerRef.current.style.transform = `translate3d(${sx.toFixed(2)}%, ${sy.toFixed(2)}%, 0) scale(1.06)`;
      }
      if (titleLayerRef.current) {
        titleLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0)`;
      }
      if (midLayerRef.current) {
        midLayerRef.current.style.transform = `translate3d(${mx.toFixed(2)}%, ${my.toFixed(2)}%, 0) scale(1.06)`;
      }
      if (nearLayerRef.current) {
        nearLayerRef.current.style.transform = `translate3d(${nx.toFixed(2)}%, ${ny.toFixed(2)}%, 0) scale(1.07)`;
      }
      if (relightLayerRef.current && spec.relightPreset?.enabled) {
        relightLayerRef.current.style.background = `radial-gradient(circle 42% at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, ${spec.relightPreset.lightColor}, rgba(10, 14, 28, ${spec.relightPreset.ambient}) 78%)`;
      }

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
        applyTransforms(0, 0, 50, 35);
        return;
      }

      const k = 1 - Math.exp(-7.5 * dt);
      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.x += (tgt.x - cur.x) * k;
      cur.y += (tgt.y - cur.y) * k;
      cur.lx += (tgt.lx - cur.lx) * k;
      cur.ly += (tgt.ly - cur.ly) * k;

      applyTransforms(cur.x, cur.y, cur.lx, cur.ly);

      const unsettled =
        Math.abs(tgt.x - cur.x) > 0.002 ||
        Math.abs(tgt.y - cur.y) > 0.002 ||
        Math.abs(tgt.lx - cur.lx) > 0.1 ||
        Math.abs(tgt.ly - cur.ly) > 0.1;
      if (unsettled) wake();
    }

    function wake() {
      if (disposed || rafId || !visible || document.hidden) return;
      rafId = window.requestAnimationFrame(tick);
    }
    wakeRef.current = wake;

    const io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible) wake();
        else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.02 },
    );
    if (containerRef.current) io.observe(containerRef.current);

    applyTransforms(currentRef.current.x, currentRef.current.y, currentRef.current.lx, currentRef.current.ly);
    wake();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, [page.pageId]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'touch') return;
    const el = containerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const rx = (e.clientX - r.left) / r.width;
    const ry = (e.clientY - r.top) / r.height;
    const nx = Math.max(-1, Math.min(1, rx * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ry * 2 - 1));
    targetRef.current.x = nx;
    targetRef.current.y = ny;
    targetRef.current.lx = Math.max(5, Math.min(95, rx * 100));
    targetRef.current.ly = Math.max(5, Math.min(95, ry * 100));
    setSliderX(Math.round(nx * 100));
    wakeRef.current();
  }

  function handlePointerLeave() {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
    targetRef.current.lx = 50;
    targetRef.current.ly = 35;
    setSliderX(0);
    wakeRef.current();
  }

  function handleSliderChange(val: number) {
    setSliderX(val);
    const px = val / 100;
    targetRef.current.x = px;
    targetRef.current.y = 0;
    targetRef.current.lx = 50 + px * 35;
    currentRef.current.x = px;
    wakeRef.current();
  }

  const isMultiPlane = Boolean(page.midSrc || page.nearSrc || page.actorOverlay);
  const showScene = !isMultiPlane || layerFilter === 'all' || layerFilter === 'scene';
  const showMid = isMultiPlane && (layerFilter === 'all' || layerFilter === 'mid');
  const showNear = isMultiPlane && (layerFilter === 'all' || layerFilter === 'near');

  const hasAdvancedControls = isMultiPlane || page.atmosphere !== 'none' || Boolean(page.relightPreset?.enabled);

  return (
    <div
      className={`overflow-hidden rounded-[28px] border border-border/80 bg-card text-foreground shadow-craft-lg ${className}`}
    >
      {/* Top Sunlit Storybook Bar (Calm default for ages 3–6; advanced layer controls tucked behind 1 quiet button) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-background/85 px-3.5 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-honey-soft px-3 py-1 font-display text-xs font-extrabold text-honey-ink">
            <Sparkles className="h-3.5 w-3.5 text-coral" />
            <span>Tranh sống động</span>
          </span>
          {calmFocusMode && (
            <span className="inline-flex items-center rounded-full bg-jade-soft px-2.5 py-1 text-[11px] font-bold text-jade-ink">
              Chế độ tập trung đọc
            </span>
          )}
        </div>

        {hasAdvancedControls && (
          <button
            type="button"
            onClick={() => {
              audioEngine.playWoodTap(470);
              setShowControls((v) => !v);
            }}
            aria-expanded={showControls}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 font-display text-xs font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
              showControls
                ? 'border-ocean/40 bg-ocean-soft text-ocean-ink'
                : 'border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Tùy chỉnh cảnh</span>
          </button>
        )}
      </div>

      {showControls && hasAdvancedControls && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/45 px-3.5 py-2 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {isMultiPlane && (
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border/75 bg-card p-1">
                <Layers className="ml-2 mr-0.5 hidden h-3.5 w-3.5 text-ocean sm:block" />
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
                    className={`min-h-9 rounded-full px-2.5 py-1 font-display text-[11px] font-bold transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                      layerFilter === m.id
                        ? 'bg-ocean text-primary-foreground shadow-craft-sm'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {isMultiPlane && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playWoodTap(460);
                  setDofBokeh((v) => !v);
                }}
                aria-pressed={dofBokeh}
                className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-3 py-1 font-display text-[11px] font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                  dofBokeh
                    ? 'border-jade bg-jade text-primary-foreground'
                    : 'border-border/80 bg-card text-foreground hover:bg-muted'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Xóa phông</span>
              </button>
            )}

            {page.atmosphere !== 'none' && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playWoodTap(470);
                  setShowAtmosphere((v) => !v);
                }}
                aria-pressed={showAtmosphere}
                className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-3 py-1 font-display text-[11px] font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                  showAtmosphere
                    ? 'border-honey/60 bg-honey-soft text-honey-ink'
                    : 'border-border/80 bg-card text-foreground hover:bg-muted'
                }`}
                aria-label="Bật tắt hiệu ứng không gian"
              >
                {page.atmosphere === 'rain' ? (
                  <CloudRain className="h-3.5 w-3.5" />
                ) : (
                  <Wind className="h-3.5 w-3.5" />
                )}
                <span>Không khí</span>
              </button>
            )}

            {page.relightPreset?.enabled && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playWoodTap(500);
                  setRelightOn((v) => !v);
                }}
                aria-pressed={relightOn}
                className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-3 py-1 font-display text-[11px] font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                  relightOn
                    ? 'border-honey/60 bg-honey-soft text-honey-ink'
                    : 'border-border/80 bg-card text-foreground hover:bg-muted'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Ánh trăng</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Shared 16:9 Multi-Plane Living Picture-Book Stage */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative aspect-[16/9] w-full select-none overflow-hidden touch-pan-y"
        style={{
          background:
            layerFilter === 'all' || layerFilter === 'scene'
              ? '#f4ede0'
              : 'repeating-conic-gradient(#efe7d8 0% 25%, #e6dcc8 0% 50%) 50% / 28px 28px',
        }}
        role="application"
        aria-label={`Tranh sống động: ${page.title}`}
      >
        {/* PLANE 1: z-scene (Crisp Background or Unified Full Painting) */}
        <div
          ref={sceneLayerRef}
          className="pointer-events-none absolute inset-0 z-10 [backface-visibility:hidden]"
          style={{ opacity: showScene ? 1 : 0, transition: 'opacity 260ms ease' }}
        >
          <img
            src={page.sceneSrc}
            alt={page.title}
            loading="eager"
            className="block h-full w-full object-cover"
          />
        </div>

        {/* PLANE 2: Monumental Z-Sandwiched Typography */}
        {layerFilter === 'all' && (
          <div
            ref={titleLayerRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 [backface-visibility:hidden]"
          >
            <div
              className={`absolute whitespace-nowrap font-display font-extrabold tracking-tight ${page.coverPosClass} ${page.coverColorClass}`}
              style={{
                fontSize: 'clamp(1.25rem, min(5.4vw, 8.8dvh), 4.0rem)',
                lineHeight: 0.96,
              }}
            >
              {page.coverVeil && (
                <span
                  className="pointer-events-none absolute -inset-x-10 -inset-y-6 -z-10"
                  style={{ background: page.coverVeil }}
                />
              )}
              {page.coverWord}
            </div>
          </div>
        )}

        {/* PLANE 3: z-mid (Only mounted for genuine bespoke multi-plane or modular actor stages) */}
        {isMultiPlane && (page.midSrc || page.actorOverlay) && (
          <div
            ref={midLayerRef}
            className="pointer-events-none absolute inset-0 z-30 [backface-visibility:hidden]"
            style={{ opacity: showMid ? 1 : 0, transition: 'opacity 260ms ease' }}
          >
            {page.midSrc ? (
              <img
                src={page.midSrc}
                alt=""
                aria-hidden="true"
                loading="eager"
                className="block h-full w-full object-cover"
              />
            ) : null}
            {page.actorOverlay ? (
              <div className="flex h-full w-full items-end justify-center pb-[12%]">
                <img
                  src={page.actorOverlay.src}
                  alt={page.actorOverlay.alt}
                  loading="eager"
                  className="vv-actor-breathe max-h-[54%] max-w-[44%] object-contain drop-shadow-[0_18px_24px_rgba(12,18,24,0.42)]"
                />
              </div>
            ) : null}
          </div>
        )}

        {/* PLANE 4: z-near (Only mounted for genuine bespoke multi-plane stages) */}
        {isMultiPlane && page.nearSrc && (
          <div
            ref={nearLayerRef}
            className="pointer-events-none absolute inset-0 z-40 [backface-visibility:hidden]"
            style={{
              opacity: showNear ? 1 : 0,
              filter: dofBokeh ? 'blur(1.4px)' : 'none',
              transition: 'opacity 260ms ease, filter 260ms ease',
            }}
          >
            <img
              src={page.nearSrc}
              alt=""
              aria-hidden="true"
              loading="eager"
              className="block h-full w-full object-cover"
            />
          </div>
        )}

        {/* MICRO-ATMOSPHERE LAYER */}
        {layerFilter === 'all' && showAtmosphere && <AtmosphereOverlay kind={page.atmosphere} />}

        {/* INTERACTIVE MOONLIGHT / LANTERN RELIGHT LAYER */}
        {layerFilter === 'all' && page.relightPreset?.enabled && relightOn && (
          <div
            ref={relightLayerRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[44] mix-blend-soft-light transition-opacity duration-300"
          />
        )}

        {/* PLANE 5: Depth-Synchronized Interactive Vbee Phonetic Hotspots (Desktop >= sm) */}
        {layerFilter === 'all' &&
          page.hotspots.map((spot, idx) => {
            const isSel = activeSpot.word === spot.word;
            return (
              <button
                key={`${page.pageId}-${spot.word}`}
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
                className={`absolute z-50 hidden min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 font-display text-xs font-extrabold shadow-craft-md backdrop-blur-md transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] sm:inline-flex cursor-pointer ${
                  isSel
                    ? 'border-honey bg-honey text-foreground ring-4 ring-honey/35'
                    : 'border-black/12 bg-card/94 text-foreground hover:border-honey hover:bg-honey-soft'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
                <span>{spot.word}</span>
              </button>
            );
          })}
      </div>

      {/* Mobile Clean Phonetic Word Pill Strip (< sm keeps the 16:9 artwork 100% uncluttered!) */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border/65 bg-background/75 px-3.5 py-2.5 sm:hidden">
        {page.hotspots.map((spot) => {
          const isSel = activeSpot.word === spot.word;
          return (
            <button
              key={`mob-${page.pageId}-${spot.word}`}
              type="button"
              onClick={() => speakSpot(spot)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 font-display text-xs font-extrabold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer ${
                isSel
                  ? 'border-honey bg-honey text-foreground shadow-craft-sm'
                  : 'border-border/80 bg-card text-foreground'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>{spot.word}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom Active Word Callout + Warm Tilt Slider */}
      <div className="flex flex-col gap-3 border-t border-border/70 bg-background/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => speakSpot(activeSpot)}
            className="tile-tactile tile-honey-solid flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl cursor-pointer"
            aria-label={`Đọc lại tiếng ${activeSpot.word}`}
          >
            <Volume2 className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display text-lg font-extrabold text-foreground sm:text-xl">
                {activeSpot.word}
              </span>
              <span className="text-xs font-bold text-muted-foreground">({activeSpot.label})</span>
            </div>
            <p className="truncate text-xs text-muted-foreground">{activeSpot.hint}</p>
          </div>
        </div>

        <label className="flex items-center gap-2.5 rounded-2xl border border-border/75 bg-card px-3 py-1 font-display text-xs font-bold text-foreground shadow-craft-sm">
          <MoveHorizontal className="h-4 w-4 shrink-0 text-coral" />
          <span className="whitespace-nowrap">Nghiêng tranh</span>
          <input
            type="range"
            min={-100}
            max={100}
            value={sliderX}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            className="h-9 w-24 cursor-pointer accent-coral sm:w-28"
            aria-label="Nghiêng góc nhìn tranh sống động"
          />
        </label>
      </div>
    </div>
  );
}
