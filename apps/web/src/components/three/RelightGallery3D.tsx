import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import { Eye, Sparkles, Sun, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createRelightSurface,
  type RelightInspectMode,
  type RelightSurfaceHandle,
} from './paintRelightEngine';

export interface RelightHotspot {
  word: string;
  label: string;
  xPct: number;
  yPct: number;
  hint: string;
}

export interface RelightDioramaSpec {
  id: 'village' | 'workshop' | 'kite' | 'bay';
  title: string;
  shortTitle: string;
  subtitle: string;
  basePath: string;
  metal: number;
  hotspots: readonly RelightHotspot[];
}

const DIORAMAS: readonly RelightDioramaSpec[] = [
  {
    id: 'village',
    title: 'Làng Đánh Vần Mùa Xuân',
    shortTitle: 'Làng Xuân',
    subtitle: 'Di chuột hoặc kéo tay để chiếu nắng sớm qua mái ngói cong, cầu đỏ và suối trong.',
    basePath: '/3d/relight/diorama-village',
    metal: 0,
    hotspots: [
      { word: 'nhà', label: 'Đình gỗ', xPct: 37, yPct: 45, hint: 'Ngôi đình gỗ mái ngói cong ấm áp.' },
      { word: 'cầu', label: 'Cầu đỏ', xPct: 67, yPct: 68, hint: 'Cây cầu đỏ bắc qua dòng suối trong.' },
      { word: 'chim', label: 'Chim nhỏ', xPct: 69, yPct: 57, hint: 'Chú chim nhỏ hót vang trên thành cầu.' },
      { word: 'bướm', label: 'Bướm vàng', xPct: 21, yPct: 18, hint: 'Chú bướm vàng bay bên cành hoa đào.' },
      { word: 'suối', label: 'Suối xanh', xPct: 52, yPct: 86, hint: 'Dòng suối trong vắt lấp lánh đá cuội.' },
    ],
  },
  {
    id: 'workshop',
    title: 'Xưởng Đồ Chơi Thủ Công',
    shortTitle: 'Xưởng Đồ Chơi',
    subtitle: 'Soi ánh sáng vàng lên chuông đồng chạm khắc, đèn ông sao, trống hội và thuyền gỗ.',
    basePath: '/3d/relight/diorama-workshop',
    metal: 1,
    hotspots: [
      { word: 'chuông', label: 'Chuông đồng', xPct: 15, yPct: 48, hint: 'Tiếng chuông đồng ngân vang thật trong.' },
      { word: 'đèn', label: 'Đèn ông sao', xPct: 33, yPct: 47, hint: 'Chiếc đèn ông sao năm cánh tỏa sáng.' },
      { word: 'trống', label: 'Trống hội', xPct: 48, yPct: 66, hint: 'Tiếng trống hội rộn ràng ngày xuân.' },
      { word: 'chong', label: 'Chong chóng', xPct: 63, yPct: 44, hint: 'Cánh chong chóng bốn màu quay tít.' },
      { word: 'thuyền', label: 'Thuyền gỗ', xPct: 79, yPct: 73, hint: 'Con thuyền gỗ căng buồm ra khơi.' },
      { word: 'diều', label: 'Diều sáo', xPct: 77, yPct: 26, hint: 'Cánh diều sáo với đôi ống sáo đồng.' },
    ],
  },
  {
    id: 'kite',
    title: 'Đồi Gió & Cánh Diều Sáo',
    shortTitle: 'Đồi Diều Sáo',
    subtitle: 'Ánh hoàng hôn chiếu xuyên cánh diều lụa, ruộng bậc thang và hoa cỏ trên đồi.',
    basePath: '/3d/relight/diorama-kite-hill',
    metal: 0,
    hotspots: [
      { word: 'diều', label: 'Diều sáo', xPct: 63, yPct: 35, hint: 'Cánh diều sáo no gió bay cao.' },
      { word: 'nhà', label: 'Chòi gỗ', xPct: 27, yPct: 74, hint: 'Chòi gỗ ấm ánh đèn lồng giữa đồi cỏ.' },
      { word: 'núi', label: 'Núi xanh', xPct: 20, yPct: 44, hint: 'Dãy núi xanh trùng điệp trong mây chiều.' },
      { word: 'hoa', label: 'Hoa cỏ', xPct: 15, yPct: 86, hint: 'Những bông hoa vàng rung rinh trong gió.' },
    ],
  },
  {
    id: 'bay',
    title: 'Vịnh Trăng & Thuyền Đèn Lồng',
    shortTitle: 'Vịnh Trăng',
    subtitle: 'Di chuyển nguồn sáng để thấy ánh vàng lướt trên cánh buồm, hoa đăng và mặt vịnh.',
    basePath: '/3d/relight/diorama-moon-bay',
    metal: 1,
    hotspots: [
      { word: 'thuyền', label: 'Thuyền buồm', xPct: 35, yPct: 62, hint: 'Thuyền gỗ có khoang đèn lồng ấm áp.' },
      { word: 'buồm', label: 'Cánh buồm', xPct: 35, yPct: 33, hint: 'Hai cánh buồm căng gió giữa vịnh đêm.' },
      { word: 'trăng', label: 'Trăng khuyết', xPct: 65, yPct: 17, hint: 'Vầng trăng khuyết tỏa sáng trên bầu trời.' },
      { word: 'đèn', label: 'Đèn trời', xPct: 58, yPct: 33, hint: 'Những chiếc đèn lồng bay lên trời cao.' },
      { word: 'sen', label: 'Hoa đăng', xPct: 56, yPct: 86, hint: 'Đèn hoa sen lung linh trôi trên mặt nước.' },
    ],
  },
];

interface RelightGallery3DProps {
  compact?: boolean;
  className?: string;
}

export function RelightGallery3D({ compact = false, className = '' }: RelightGallery3DProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RelightSurfaceHandle | null>(null);

  const [sceneId, setSceneId] = useState<RelightDioramaSpec['id']>('village');
  const [inspectMode, setInspectMode] = useState<RelightInspectMode>('lighting');
  const [lightAngle, setLightAngle] = useState<number>(-0.32);
  const [webglOk, setWebglOk] = useState(true);

  const activeScene = DIORAMAS.find((d) => d.id === sceneId) ?? DIORAMAS[0]!;
  const [activeSpot, setActiveSpot] = useState<RelightHotspot>(activeScene.hotspots[0]!);

  useEffect(() => {
    setActiveSpot(activeScene.hotspots[0]!);
  }, [activeScene]);

  const speakSpot = useCallback((spot: RelightHotspot) => {
    setActiveSpot(spot);
    audioEngine.playSparklePop();
    const sp = spellSyllable(spot.word);
    const clipKey = getSpellAudioKeyForWord(spot.word);
    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
  }, []);

  // Initialize MengTo WebGL2 relight engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const handle = createRelightSurface(canvas);
    if (!handle) {
      setWebglOk(false);
      return;
    }
    engineRef.current = handle;

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (w > 2 && h > 2) handle.resize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    return () => {
      ro.disconnect();
      handle.dispose();
      engineRef.current = null;
    };
  }, []);

  // Load 4 maps whenever active scene changes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    void engine
      .loadMaps({
        paint: `${activeScene.basePath}.webp`,
        depth: `${activeScene.basePath}-depth.webp`,
        normal: `${activeScene.basePath}-normal.webp`,
        roughness: `${activeScene.basePath}-roughness.webp`,
        metal: activeScene.metal,
      })
      .then(() => {
        engine.setInspectMode(inspectMode);
        engine.setLight(lightAngle, 0.26);
      });
  }, [activeScene, inspectMode, lightAngle]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const stage = stageRef.current;
    const engine = engineRef.current;
    if (!stage || !engine) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    setLightAngle(Number(nx.toFixed(2)));
    engine.setLight(nx, ny);
  }

  return (
    <div
      className={`overflow-hidden rounded-[2rem] border border-border/80 bg-[#141a1d] text-white shadow-craft-lg ${className}`}
    >
      {/* Top Scene Switcher + Studio Light Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#182024] px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {DIORAMAS.map((d) => {
            const active = d.id === sceneId;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  audioEngine.playWoodTap(520);
                  setSceneId(d.id);
                }}
                aria-pressed={active}
                className={`min-h-9 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? 'bg-amber-300 text-slate-950 shadow-sm'
                    : 'bg-white/10 text-white/90 hover:bg-white/20'
                }`}
              >
                {d.shortTitle}
              </button>
            );
          })}
        </div>

        {/* MengTo Folvra Surface Map Inspector (Lighting | Depth | Normals | Roughness) */}
        {!compact && (
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-black/30 p-1">
            <Eye className="ml-2 mr-1 hidden h-3.5 w-3.5 text-amber-200 sm:block" />
            {(
              [
                { id: 'lighting', label: 'Ánh sáng 3D' },
                { id: 'depth', label: 'Độ sâu' },
                { id: 'normal', label: 'Pháp tuyến' },
                { id: 'roughness', label: 'Độ nhám' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  audioEngine.playWoodTap(480);
                  setInspectMode(m.id);
                  engineRef.current?.setInspectMode(m.id);
                }}
                aria-pressed={inspectMode === m.id}
                className={`min-h-9 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  inspectMode === m.id
                    ? 'bg-white text-slate-950'
                    : 'text-white/80 hover:bg-white/15'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Relit Painted 3D Viewport (16:9 Cinema Frame with Interactive Phonetic Hotspots) */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerMove}
        className="relative aspect-[16/9] w-full select-none overflow-hidden bg-[#0e1418] touch-pan-y"
        role="application"
        aria-label={`${activeScene.title} — Tranh 3D ánh sáng tương tác`}
      >
        {/* Crisp fallback base paint always visible underneath for instant first paint & a11y */}
        <img
          src={`${activeScene.basePath}.webp`}
          alt={activeScene.title}
          loading="eager"
          className="block h-full w-full object-cover"
        />

        {/* Real-time MengTo WebGL2 Relighting Canvas */}
        {webglOk && (
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 block h-full w-full"
            aria-hidden="true"
          />
        )}

        {/* Interactive Glowing Vietnamese Phonetic Hotspots */}
        {inspectMode === 'lighting' &&
          activeScene.hotspots.map((spot) => {
            const isSel = activeSpot.word === spot.word;
            return (
              <button
                key={spot.word}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakSpot(spot);
                }}
                style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                aria-label={`Nghe đánh vần tiếng ${spot.word} (${spot.label})`}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 inline-flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold shadow-lg backdrop-blur-md transition hover:scale-105 ${
                  isSel
                    ? 'border-amber-200 bg-amber-300/95 text-slate-950 ring-4 ring-amber-300/35'
                    : 'border-white/50 bg-slate-950/72 text-white hover:border-amber-200 hover:bg-slate-900/90'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
                <span>{spot.word}</span>
              </button>
            );
          })}
      </div>

      {/* Bottom Interactive Word Callout + Touch-Friendly Light Direction Slider */}
      <div className="flex flex-col gap-3 border-t border-white/10 bg-[#141c20] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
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
              <span className="text-xs font-bold text-white/75">· {activeSpot.label}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                <Sparkles className="h-3 w-3" /> {activeScene.title}
              </span>
            </div>
            <p className="truncate text-xs text-slate-300">{activeSpot.hint}</p>
          </div>
        </div>

        {/* Light Direction Control (works on mobile & keyboard too!) */}
        <label className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-amber-100">
          <Sun className="h-4 w-4 shrink-0 text-amber-300" />
          <span className="whitespace-nowrap">Hướng nắng</span>
          <input
            type="range"
            min={-100}
            max={100}
            value={Math.round(lightAngle * 100)}
            onChange={(e) => {
              const v = Number(e.target.value) / 100;
              setLightAngle(v);
              engineRef.current?.setLight(v, 0.28);
            }}
            className="h-9 w-24 cursor-pointer accent-amber-300 sm:w-28"
            aria-label="Điều chỉnh hướng ánh sáng 3D"
          />
        </label>
      </div>
    </div>
  );
}
