import { Button } from '@/components/ui/button';
import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import { ArrowRight, Compass, Layers, Radio, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export interface TopoStagePin {
  id: string;
  stageNum: number;
  title: string;
  subtitle: string;
  sampleWord: string;
  lessonId: string;
  coord: [number, number];
}

const STAGE_PINS: readonly TopoStagePin[] = [
  {
    id: 'stage-1',
    stageNum: 1,
    title: 'Chặng 1 · Âm & Thanh',
    subtitle: '29 chữ cái và 6 thanh điệu cơ bản',
    sampleWord: 'bà',
    lessonId: 'stage-1-1',
    coord: [0.16, 0.72],
  },
  {
    id: 'stage-2',
    stageNum: 2,
    title: 'Chặng 2 · Âm Ghép',
    subtitle: 'ch, gh, kh, ng, ngh, nh, ph, qu, th, tr',
    sampleWord: 'ghế',
    lessonId: 'stage-2-1',
    coord: [0.31, 0.57],
  },
  {
    id: 'stage-3',
    stageNum: 3,
    title: 'Chặng 3 · Vần Đôi',
    subtitle: 'Ghép vần nguyên âm đôi & thanh điệu',
    sampleWord: 'mèo',
    lessonId: 'stage-3-1',
    coord: [0.46, 0.44],
  },
  {
    id: 'stage-4',
    stageNum: 4,
    title: 'Chặng 4 · Vần Đóng',
    subtitle: 'Vần kết thúc n, ng, m, p, c, ch, t',
    sampleWord: 'bánh',
    lessonId: 'stage-4-1',
    coord: [0.61, 0.52],
  },
  {
    id: 'stage-5',
    stageNum: 5,
    title: 'Chặng 5 · Vần Mở Rộng',
    subtitle: 'Vần có âm đệm tròn môi và vần nâng cao',
    sampleWord: 'chuông',
    lessonId: 'stage-5-1',
    coord: [0.69, 0.39],
  },
  {
    id: 'stage-6',
    stageNum: 6,
    title: 'Chặng 6 · Đọc Trôi Chảy',
    subtitle: 'Luyện đọc truyện ngắn, thơ vui và câu đố',
    sampleWord: 'diều',
    lessonId: 'stage-6-1',
    coord: [0.88, 0.25],
  },
];

// Procedural multi-peak acoustic terrain heightfield matching our 6 learning stages
function terrainHeight(x: number, y: number): number {
  const ridge = (cx: number, cy: number, sx: number, sy: number, amp: number) =>
    amp * Math.exp(-(((x - cx) * (x - cx)) / sx + ((y - cy) * (y - cy)) / sy));
  const u = x + 0.04 * Math.sin(8 * y + 2 * x);
  const v = y + 0.032 * Math.sin(10 * x - 3 * y);
  return (
    ridge(0.18, 0.72, 0.042, 0.045, 0.56) +
    ridge(0.46, 0.44, 0.055, 0.052, 0.84) +
    ridge(0.75, 0.35, 0.058, 0.052, 0.96) +
    ridge(0.87, 0.27, 0.035, 0.038, 0.62) -
    ridge(0.37, 0.28, 0.025, 0.032, 0.28) +
    0.11 * Math.sin(10 * u + 4 * v) +
    0.055 * Math.cos(16 * v - 4 * u) +
    0.032 * Math.sin(24 * u + 11 * v)
  );
}

type Segment = [[number, number, number], [number, number, number]];

const COLS = 92;
const ROWS = 58;

// Precompute mesh vertices & marching-triangles contour levels once at module load
const VERTICES: Array<[number, number, number]> = Array.from(
  { length: (COLS + 1) * (ROWS + 1) },
  (_, i) => {
    const x = (i % (COLS + 1)) / COLS;
    const y = Math.floor(i / (COLS + 1)) / ROWS;
    return [x, y, terrainHeight(x, y)];
  },
);

const CONTOUR_LEVELS = new Map<number, Segment[]>();
{
  const step = 0.048;
  const sliceTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
  ) => {
    const tri: readonly [number, number, number][] = [a, b, c];
    const low = Math.ceil(Math.min(a[2], b[2], c[2]) / step);
    const high = Math.floor(Math.max(a[2], b[2], c[2]) / step);
    for (let k = low; k <= high; k++) {
      const h = k * step;
      const pts: Array<[number, number, number]> = [];
      for (let i = 0; i < 3; i++) {
        const v = tri[i]!;
        const w = tri[(i + 1) % 3]!;
        if (v[2] < h === w[2] < h) continue;
        const denom = w[2] - v[2];
        if (Math.abs(denom) < 1e-6) continue;
        const t = (h - v[2]) / denom;
        pts.push([v[0] + t * (w[0] - v[0]), v[1] + t * (w[1] - v[1]), h]);
      }
      if (pts.length === 2) {
        let arr = CONTOUR_LEVELS.get(k);
        if (!arr) {
          arr = [];
          CONTOUR_LEVELS.set(k, arr);
        }
        arr.push([pts[0]!, pts[1]!]);
      }
    }
  };

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * (COLS + 1) + x;
      const a = VERTICES[i]!;
      const b = VERTICES[i + 1]!;
      const c = VERTICES[i + COLS + 1]!;
      const d = VERTICES[i + COLS + 2]!;
      sliceTri(a, b, d);
      sliceTri(a, d, c);
    }
  }
}

// 1,400 deterministic shimmer dust particles displaced by expanding seismic sound waves
const SHIMMER_DUST: Array<[number, number, number]> = (() => {
  let seed = 87031;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: 1400 }, () => [rand(), rand(), rand()]);
})();

interface TopographyMap3DProps {
  compact?: boolean;
  onSelectStage?: (stageId: string) => void;
}

export function TopographyMap3D({ compact = false, onSelectStage }: TopographyMap3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'relief' | 'atlas'>('relief');
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const modeRef = useRef<'relief' | 'atlas'>('relief');
  const selectedRef = useRef<number>(0);
  const launchWaveRef = useRef<((u: number, v: number) => void) | null>(null);
  const rebuildBaseRef = useRef<(() => void) | null>(null);

  const activeStage = STAGE_PINS[selectedIdx] ?? STAGE_PINS[0]!;

  const speakStage = useCallback(
    (idx: number, withWave = true) => {
      const stage = STAGE_PINS[idx];
      if (!stage) return;
      setSelectedIdx(idx);
      selectedRef.current = idx;
      onSelectStage?.(stage.id);
      audioEngine.playWoodTap(420 + idx * 45);
      const sp = spellSyllable(stage.sampleWord);
      const clipKey = getSpellAudioKeyForWord(stage.sampleWord);
      void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
      if (withWave) {
        launchWaveRef.current?.(stage.coord[0], stage.coord[1]);
      }
    },
    [onSelectStage],
  );

  useEffect(() => {
    modeRef.current = mode;
    rebuildBaseRef.current?.();
  }, [mode]);

  useEffect(() => {
    selectedRef.current = selectedIdx;
  }, [selectedIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseCanvas = document.createElement('canvas');
    const baseCtx = baseCanvas.getContext('2d');
    if (!baseCtx) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let w = 1;
    let h = 1;
    let aim: { x: number; y: number } | null = null;
    let wave: { u: number; v: number; start: number } | null = null;
    let rafId = 0;
    let visible = true;
    let disposed = false;

    function project(p: [number, number, number], raised: boolean): [number, number] {
      if (!raised) return [p[0] * w, p[1] * h];
      return [
        (0.12 + 0.68 * p[0] + 0.14 * p[1]) * w,
        (0.45 - 0.18 * p[0] + 0.44 * p[1] - 0.28 * p[2]) * h,
      ];
    }

    function pinScreenPos(pin: TopoStagePin, raised: boolean): [number, number] {
      const z = terrainHeight(pin.coord[0], pin.coord[1]);
      return project([pin.coord[0], pin.coord[1], z], raised);
    }

    function drawContourLines(targetCtx: CanvasRenderingContext2D, raised: boolean, muted = false) {
      targetCtx.lineJoin = 'round';
      for (const [k, segments] of CONTOUR_LEVELS.entries()) {
        const major = k % 4 === 0;
        targetCtx.strokeStyle = raised
          ? major
            ? '#9be0eb'
            : '#5c8fa8'
          : muted
            ? major
              ? '#314957'
              : '#233645'
            : major
              ? '#77b2c7'
              : '#3d6379';
        targetCtx.lineWidth = major ? 1.0 : 0.55;
        targetCtx.beginPath();
        for (const [a, b] of segments) {
          const pa = project(a, raised);
          const pb = project(b, raised);
          targetCtx.moveTo(pa[0], pa[1]);
          targetCtx.lineTo(pb[0], pb[1]);
        }
        targetCtx.stroke();
      }
    }

    function buildBase() {
      if (!ctx || !baseCtx) return;
      const raised = modeRef.current === 'relief';
      ctx.fillStyle = '#0d1924';
      ctx.fillRect(0, 0, w, h);
      drawContourLines(ctx, false, raised);

      if (raised) {
        const perimeter: Array<[number, number, number]> = [
          [0, 0, 0],
          [1, 0, 0],
          [1, 1, 0],
          [0, 1, 0],
        ];
        ctx.beginPath();
        perimeter.forEach((pt, idx) => {
          const [px, py] = project(pt, true);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fillStyle = '#152736';
        ctx.fill();

        // Painter's order: draw back rows before near rows for raised oblique shaded relief
        for (let y = 0; y < ROWS; y++) {
          for (let x = COLS - 1; x >= 0; x--) {
            const i = y * (COLS + 1) + x;
            const a = VERTICES[i]!;
            const b = VERTICES[i + 1]!;
            const c = VERTICES[i + COLS + 1]!;
            const d = VERTICES[i + COLS + 2]!;
            const slope = Math.max(-16, Math.min(22, 185 * (b[2] - a[2]) - 135 * (c[2] - a[2])));
            const shade = Math.round(30 + 34 * a[2] + slope);
            ctx.fillStyle = `rgb(${shade}, ${shade + 24}, ${shade + 37})`;
            ctx.beginPath();
            const pa = project(a, true);
            const pb = project(b, true);
            const pd = project(d, true);
            const pc = project(c, true);
            ctx.moveTo(pa[0], pa[1]);
            ctx.lineTo(pb[0], pb[1]);
            ctx.lineTo(pd[0], pd[1]);
            ctx.lineTo(pc[0], pc[1]);
            ctx.closePath();
            ctx.fill();
          }
        }
        drawContourLines(ctx, true, false);
      }

      baseCanvas.width = canvas!.width;
      baseCanvas.height = canvas!.height;
      baseCtx.clearRect(0, 0, baseCanvas.width, baseCanvas.height);
      baseCtx.drawImage(canvas!, 0, 0);
    }

    function drawFrame(nowMs: number) {
      rafId = 0;
      if (!ctx || disposed) return;
      ctx.drawImage(baseCanvas, 0, 0, w, h);

      const raised = modeRef.current === 'relief';

      // Pointer flashlight glow highlighting nearby contour lines
      if (aim && !motion.matches) {
        const radius = Math.min(w, h) * 0.2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(aim.x, aim.y, radius, 0, Math.PI * 2);
        ctx.clip();
        const glow = ctx.createRadialGradient(aim.x, aim.y, 0, aim.x, aim.y, radius);
        glow.addColorStop(0, 'rgba(155, 232, 248, 0.92)');
        glow.addColorStop(1, 'rgba(155, 232, 248, 0)');
        ctx.beginPath();
        for (const segs of CONTOUR_LEVELS.values()) {
          for (const [a, b] of segs) {
            const pa = project(a, raised);
            const pb = project(b, raised);
            ctx.moveTo(pa[0], pa[1]);
            ctx.lineTo(pb[0], pb[1]);
          }
        }
        ctx.strokeStyle = glow;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      // Dotted expedition path connecting Chặng 1 -> Chặng 6
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      STAGE_PINS.forEach((pin, idx) => {
        const [px, py] = pinScreenPos(pin, raised);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = 'rgba(255, 214, 128, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Stage pins + crisp labels
      STAGE_PINS.forEach((pin, idx) => {
        const [px, py] = pinScreenPos(pin, raised);
        const isSel = idx === selectedRef.current;

        if (isSel) {
          ctx.beginPath();
          ctx.arc(px, py, 12, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 214, 118, 0.25)';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(px, py, isSel ? 6 : 4.2, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? '#ffd573' : '#9be0eb';
        ctx.fill();
        ctx.strokeStyle = '#0d1924';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const fontSize = Math.max(11, Math.min(14, w * 0.017));
        ctx.font = `${isSel ? '700' : '600'} ${fontSize}px system-ui, -apple-system, sans-serif`;
        const label = `Chặng ${pin.stageNum}`;
        const tw = ctx.measureText(label).width;
        const bx = Math.max(8, Math.min(w - tw - 18, px - tw / 2 - 6));
        const by = Math.max(10, py - 28);

        ctx.fillStyle = isSel ? 'rgba(255, 213, 115, 0.96)' : 'rgba(13, 25, 36, 0.84)';
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 12, 20, 8);
        ctx.fill();

        ctx.fillStyle = isSel ? '#0f172a' : '#e2f1f5';
        ctx.fillText(label, bx + 6, by + 14);
      });

      // Expanding acoustic seismic sound wave + 1,400 displaced shimmer particles
      if (wave && !motion.matches) {
        const [wx, wy] = project([wave.u, wave.v, terrainHeight(wave.u, wave.v)], raised);
        const reach = Math.hypot(Math.max(wx, w - wx), Math.max(wy, h - wy));
        const progress = (nowMs - wave.start) / 1550;
        const radius = (reach + 70) * progress;
        if (progress >= 1) {
          wave = null;
        } else {
          ctx.strokeStyle = `rgba(155, 232, 248, ${0.46 * (1 - progress)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(wx, wy, Math.max(0, radius), 0, Math.PI * 2);
          ctx.stroke();

          for (const [du, dv, ds] of SHIMMER_DUST) {
            const dx = du * w - wx;
            const dy = dv * h - wy;
            const d = Math.hypot(dx, dy);
            const lag = radius - d;
            if (lag < -26 || lag > 78) continue;
            const crest = Math.exp(-((lag / 19) * (lag / 19)));
            const wakeRing = Math.exp(-(((lag - 31) / 26) * ((lag - 31) / 26)));
            const shift = (crest * (11 + ds * 22) - wakeRing * 5) / Math.max(d, 1);
            ctx.globalAlpha = (crest + 0.28 * wakeRing) * (0.45 + 0.55 * ds);
            ctx.fillStyle = ds > 0.84 ? '#ffd77a' : '#b8ebfa';
            ctx.fillRect(wx + dx * (1 + shift), wy + dy * (1 + shift), 1.4 + ds * 1.2, 1.4 + ds * 1.2);
          }
          ctx.globalAlpha = 1;
          schedule();
        }
      }
    }

    function schedule() {
      if (disposed || rafId || !visible || document.hidden) return;
      rafId = window.requestAnimationFrame(drawFrame);
    }

    function launchWave(u: number, v: number) {
      if (motion.matches) return;
      wave = { u, v, start: performance.now() };
      schedule();
    }

    launchWaveRef.current = launchWave;
    rebuildBaseRef.current = () => {
      buildBase();
      drawFrame(performance.now());
      schedule();
    };

    function findPinNear(x: number, y: number): number {
      const raised = modeRef.current === 'relief';
      let best = -1;
      let bestDist = 36;
      STAGE_PINS.forEach((pin, idx) => {
        const [px, py] = pinScreenPos(pin, raised);
        const dist = Math.hypot(px - x, py - y);
        if (dist < bestDist) {
          bestDist = dist;
          best = idx;
        }
      });
      return best;
    }

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType === 'touch') return;
      const rect = canvas!.getBoundingClientRect();
      aim = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      schedule();
    }

    function onPointerLeave() {
      aim = null;
      schedule();
    }

    function onPointerDown(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return;
      const rect = canvas!.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const pinIdx = findPinNear(px, py);
      if (pinIdx >= 0) {
        speakStage(pinIdx, true);
      } else {
        const u = Math.max(0.02, Math.min(0.98, px / Math.max(1, w)));
        const v = Math.max(0.02, Math.min(0.98, py / Math.max(1, h)));
        const elev = terrainHeight(u, v);
        audioEngine.playWoodTap(Math.round(360 + Math.max(0, elev) * 260));
        launchWave(u, v);
      }
    }

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointercancel', onPointerLeave);
    canvas.addEventListener('pointerdown', onPointerDown);

    const resize = () => {
      w = Math.max(1, canvas.clientWidth);
      h = Math.max(1, canvas.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildBase();
      drawFrame(performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (!visible) {
          wave = null;
          aim = null;
        } else {
          schedule();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) wave = null;
      else schedule();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Immediate render on mount
    resize();

    return () => {
      disposed = true;
      launchWaveRef.current = null;
      rebuildBaseRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointercancel', onPointerLeave);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, [speakStage]);

  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-700/80 bg-[#0d1924] text-white shadow-soft">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-teal-200">
            Bản Đồ Địa Hình Sóng Âm · Chặng 1 → Chặng 6
          </p>
          <p className="text-xs text-slate-300">
            Chạm vào bất kỳ đỉnh núi hoặc mốc chặng nào để phát sóng âm địa chấn &amp; nghe vần tiêu biểu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              audioEngine.playWoodTap(520);
              setMode('relief');
            }}
            aria-pressed={mode === 'relief'}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
              mode === 'relief'
                ? 'border-teal-200 bg-teal-200 text-slate-950'
                : 'border-white/20 bg-white/8 text-white/90 hover:bg-white/16'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Địa hình 3D</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playWoodTap(470);
              setMode('atlas');
            }}
            aria-pressed={mode === 'atlas'}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
              mode === 'atlas'
                ? 'border-teal-200 bg-teal-200 text-slate-950'
                : 'border-white/20 bg-white/8 text-white/90 hover:bg-white/16'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Đường đồng mức</span>
          </button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              audioEngine.playSparklePop();
              launchWaveRef.current?.(activeStage.coord[0], activeStage.coord[1]);
            }}
            className="min-h-9 rounded-full border border-amber-300/50 bg-amber-400/20 px-3 text-xs font-bold text-amber-200 hover:bg-amber-300 hover:text-slate-950"
          >
            <Radio className="h-3.5 w-3.5" />
            <span>Phát sóng âm</span>
          </Button>
        </div>
      </div>

      {/* Interactive Topography Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Bản đồ địa hình sóng âm 3D kết nối 6 chặng học đánh vần tiếng Việt"
          className={`block w-full cursor-crosshair touch-pan-y ${
            compact ? 'h-[280px] sm:h-[340px]' : 'h-[340px] sm:h-[440px]'
          }`}
        />
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-[#0d1924]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-teal-200">
          {mode === 'relief'
            ? 'Địa hình nổi · 1.400 hạt sóng âm'
            : 'Bản đồ đồng mức · Hành trình 6 chặng'}
        </span>
      </div>

      {/* Bottom Stage Selector + Selected Stage Quick Launch */}
      <div className="flex flex-col gap-3 border-t border-white/10 bg-[#0a141d] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {STAGE_PINS.map((pin, idx) => {
            const active = idx === selectedIdx;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => speakStage(idx, true)}
                aria-pressed={active}
                className={`min-h-9 rounded-full border px-3 py-1 text-xs font-bold transition ${
                  active
                    ? 'border-amber-300 bg-amber-300 text-slate-950'
                    : 'border-white/15 bg-white/8 text-white/85 hover:bg-white/16'
                }`}
              >
                Chặng {pin.stageNum}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-amber-200">{activeStage.title}</div>
            <div className="text-xs text-slate-300">{activeStage.subtitle}</div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => speakStage(selectedIdx, true)}
            className="min-h-9 rounded-full border-white/25 bg-white/10 text-xs font-bold text-white hover:bg-white hover:text-slate-950"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>{activeStage.sampleWord}</span>
          </Button>
          <Button
            asChild
            size="sm"
            className="min-h-9 rounded-full bg-amber-400 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
          >
            <Link to={`/bai-hoc/${activeStage.lessonId}`}>
              <span>Vào Chặng {activeStage.stageNum}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
