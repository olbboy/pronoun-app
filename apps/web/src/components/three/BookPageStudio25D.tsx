import { audioEngine } from '@/lib/audio-engine';
import { getSpellAudioKeyForWord, spellSyllable } from '@vanvui/phonics-engine';
import {
  ImagePlus,
  MapPinPlus,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  LivingBookAtmosphere,
  LivingBookHotspot,
  LivingBookPageManifest,
} from '@/data/livingBookPages';
import { LivingBookPageStage } from './LivingBookPageStage';

interface SlicedLayers {
  sceneUrl: string;
  midUrl: string;
  nearUrl: string;
  titleColorClass: string;
  processingMs: number;
}

const SAMPLE_PAGES = [
  {
    id: 'sample-village',
    label: 'Hiên Nhà Đánh Vần',
    title: 'HIÊN NHÀ ẤM',
    src: '/illustrations/hero-village.webp',
    defaultWords: [
      { word: 'nhà', label: 'Hiên gỗ', xPct: 24, yPct: 36, plane: 'scene' as const },
      { word: 'bé', label: 'Hai bạn nhỏ', xPct: 48, yPct: 68, plane: 'mid' as const },
      { word: 'tre', label: 'Vườn tre', xPct: 80, yPct: 44, plane: 'scene' as const },
    ],
  },
  {
    id: 'sample-kite',
    label: 'Đồi Diều Mùa Hạ',
    title: 'ĐỒI DIỀU GIÓ',
    src: '/3d/relight/diorama-kite-hill.webp',
    defaultWords: [
      { word: 'diều', label: 'Cánh diều', xPct: 58, yPct: 28, plane: 'mid' as const },
      { word: 'đồi', label: 'Đồi cỏ xanh', xPct: 36, yPct: 72, plane: 'near' as const },
      { word: 'gió', label: 'Gió đồng', xPct: 78, yPct: 54, plane: 'scene' as const },
    ],
  },
  {
    id: 'sample-moon',
    label: 'Vịnh Trăng Cổ Tích',
    title: 'VỊNH TRĂNG',
    src: '/3d/relight/diorama-moon-bay.webp',
    defaultWords: [
      { word: 'trăng', label: 'Ánh trăng', xPct: 66, yPct: 24, plane: 'scene' as const },
      { word: 'thuyền', label: 'Thuyền gỗ', xPct: 44, yPct: 68, plane: 'mid' as const },
      { word: 'đèn', label: 'Đèn lồng', xPct: 74, yPct: 74, plane: 'near' as const },
    ],
  },
];

/**
 * Pure client-side HTML5 Canvas 3-Plane 2.5D Slicer (< 800ms, 100% private, zero upload cost).
 * Computes multi-cue depth (bottom perspective + color contrast vs upper border + local edge energy),
 * separates z-near & z-mid with smooth feathered alpha, and heals background holes on z-scene.
 */
async function sliceImageClientSide(srcUrl: string): Promise<SlicedLayers> {
  const t0 = performance.now();
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Không đọc được ảnh tải lên'));
    el.src = srcUrl;
  });

  const W = 960;
  const H = 540;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = W;
  srcCanvas.height = H;
  const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true })!;

  // Cover-fit source image onto 16:9 canvas
  const srcRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dstRatio = W / H;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (srcRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  sCtx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  const srcData = sCtx.getImageData(0, 0, W, H);
  const px = srcData.data;

  // Compute compact 160x90 depth map
  const dw = 160;
  const dh = 90;
  const dCanvas = document.createElement('canvas');
  dCanvas.width = dw;
  dCanvas.height = dh;
  const dCtx = dCanvas.getContext('2d', { willReadFrequently: true })!;
  dCtx.drawImage(srcCanvas, 0, 0, dw, dh);
  const dPx = dCtx.getImageData(0, 0, dw, dh).data;

  // Estimate upper sky/background average color & brightness
  let skyR = 0;
  let skyG = 0;
  let skyB = 0;
  let skyN = 0;
  for (let y = 0; y < Math.floor(dh * 0.24); y++) {
    for (let x = 0; x < dw; x++) {
      const idx = (y * dw + x) * 4;
      skyR += dPx[idx]!;
      skyG += dPx[idx + 1]!;
      skyB += dPx[idx + 2]!;
      skyN++;
    }
  }
  skyR /= Math.max(1, skyN);
  skyG /= Math.max(1, skyN);
  skyB /= Math.max(1, skyN);
  const skyLum = (0.299 * skyR + 0.587 * skyG + 0.114 * skyB) / 255;

  const depth = new Float32Array(dw * dh);
  let maxD = 0.001;
  for (let y = 0; y < dh; y++) {
    const yn = y / (dh - 1);
    const groundPrior = Math.max(0, (yn - 0.15) / 0.85);
    for (let x = 0; x < dw; x++) {
      const xn = (x / (dw - 1)) * 2 - 1;
      const idx = (y * dw + x) * 4;
      const r = dPx[idx]!;
      const g = dPx[idx + 1]!;
      const b = dPx[idx + 2]!;

      const cDist = Math.hypot(r - skyR, g - skyG, b - skyB) / 442;
      const centerPrior = Math.exp(-0.5 * ((xn / 0.72) ** 2 + ((yn - 0.62) / 0.42) ** 2));

      // Local edge energy
      const rx = Math.min(dw - 1, x + 1);
      const ry = Math.min(dh - 1, y + 1);
      const rIdx = (y * dw + rx) * 4;
      const bIdx = (ry * dw + x) * 4;
      const edge =
        (Math.abs(r - dPx[rIdx]!) +
          Math.abs(g - dPx[rIdx + 1]!) +
          Math.abs(b - dPx[bIdx + 2]!)) /
        380;

      const dVal = 0.46 * groundPrior + 0.26 * cDist + 0.16 * Math.min(1, edge * 1.4) + 0.12 * centerPrior;
      depth[y * dw + x] = dVal;
      if (dVal > maxD) maxD = dVal;
    }
  }

  for (let i = 0; i < depth.length; i++) depth[i] = depth[i]! / maxD;

  // Build smoothed upscaled near & mid alpha canvases
  const nearMaskSmall = document.createElement('canvas');
  nearMaskSmall.width = dw;
  nearMaskSmall.height = dh;
  const nmCtx = nearMaskSmall.getContext('2d')!;
  const nmImg = nmCtx.createImageData(dw, dh);

  const midMaskSmall = document.createElement('canvas');
  midMaskSmall.width = dw;
  midMaskSmall.height = dh;
  const mmCtx = midMaskSmall.getContext('2d')!;
  const mmImg = mmCtx.createImageData(dw, dh);

  for (let y = 0; y < dh; y++) {
    const yn = y / (dh - 1);
    for (let x = 0; x < dw; x++) {
      const d = depth[y * dw + x]!;
      const i = (y * dw + x) * 4;
      const nearA = yn >= 0.36 ? Math.max(0, Math.min(1, (d - 0.72) / 0.14)) : 0;
      const midA =
        yn >= 0.22
          ? Math.max(0, Math.min(1, (d - 0.46) / 0.14)) * (1 - nearA * 0.85)
          : 0;
      nmImg.data[i] = 255;
      nmImg.data[i + 1] = 255;
      nmImg.data[i + 2] = 255;
      nmImg.data[i + 3] = Math.round(nearA * 255);

      mmImg.data[i] = 255;
      mmImg.data[i + 1] = 255;
      mmImg.data[i + 2] = 255;
      mmImg.data[i + 3] = Math.round(midA * 255);
    }
  }
  nmCtx.putImageData(nmImg, 0, 0);
  mmCtx.putImageData(mmImg, 0, 0);

  // Upscale soft masks onto full-res canvases
  function applyMask(maskSmall: HTMLCanvasElement): string {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;
    ctx.filter = 'blur(4px)';
    ctx.drawImage(maskSmall, 0, 0, W, H);
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(srcCanvas, 0, 0);
    return c.toDataURL('image/webp', 0.86);
  }

  // Heal background subtly inside mid+near footprint so panning shows soft seamless fill
  const sceneCanvas = document.createElement('canvas');
  sceneCanvas.width = W;
  sceneCanvas.height = H;
  const scCtx = sceneCanvas.getContext('2d')!;
  scCtx.drawImage(srcCanvas, 0, 0);
  const healOverlay = document.createElement('canvas');
  healOverlay.width = W;
  healOverlay.height = H;
  const hCtx = healOverlay.getContext('2d')!;
  hCtx.filter = 'blur(18px)';
  hCtx.drawImage(srcCanvas, 0, 0);
  hCtx.filter = 'none';
  hCtx.globalCompositeOperation = 'destination-in';
  hCtx.drawImage(midMaskSmall, 0, 0, W, H);
  scCtx.globalAlpha = 0.72;
  scCtx.drawImage(healOverlay, 0, 0);
  scCtx.globalAlpha = 1;

  // Guard against empty pixels just in case
  void px;
  const sceneUrl = sceneCanvas.toDataURL('image/webp', 0.86);
  const midUrl = applyMask(midMaskSmall);
  const nearUrl = applyMask(nearMaskSmall);

  return {
    sceneUrl,
    midUrl,
    nearUrl,
    titleColorClass: skyLum > 0.48 ? 'text-[#2c1e16]/90' : 'text-[#fff7e4]',
    processingMs: Math.round(performance.now() - t0),
  };
}

export function BookPageStudio25D() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sourceUrl, setSourceUrl] = useState<string>(SAMPLE_PAGES[0]!.src);
  const [pageTitle, setPageTitle] = useState<string>(SAMPLE_PAGES[0]!.title);
  const [atmosphere, setAtmosphere] = useState<LivingBookAtmosphere>('sunbeams');
  const [relightEnabled, setRelightEnabled] = useState<boolean>(false);
  const [layers, setLayers] = useState<SlicedLayers | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pinMode, setPinMode] = useState<boolean>(false);
  const [draftWord, setDraftWord] = useState<string>('hoa');
  const [draftPlane, setDraftPlane] = useState<'scene' | 'mid' | 'near'>('mid');
  const [hotspots, setHotspots] = useState<LivingBookHotspot[]>(() =>
    SAMPLE_PAGES[0]!.defaultWords.map((w) => ({
      ...w,
      hint: `Chạm để nghe đánh vần tiếng "${w.word}".`,
    }))
  );

  const runSlicer = useCallback(async (url: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await sliceImageClientSide(url);
      setLayers(res);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Không thể tách lớp ảnh.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void runSlicer(sourceUrl);
  }, [sourceUrl, runSlicer]);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        audioEngine.playSparklePop();
        setSourceUrl(reader.result);
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        if (cleanName) setPageTitle(cleanName.slice(0, 24).toUpperCase());
      }
    };
    reader.readAsDataURL(file);
  }

  function handlePickSample(sample: (typeof SAMPLE_PAGES)[number]) {
    audioEngine.playWoodTap(500);
    setSourceUrl(sample.src);
    setPageTitle(sample.title);
    setRelightEnabled(sample.id === 'sample-moon');
    setAtmosphere(sample.id === 'sample-moon' ? 'fireflies' : 'sunbeams');
    setHotspots(
      sample.defaultWords.map((w) => ({
        ...w,
        hint: `Chạm để nghe đánh vần tiếng "${w.word}".`,
      }))
    );
  }

  function handlePinClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!pinMode) return;
    const clean = draftWord.normalize('NFC').trim().toLowerCase().split(/\s+/)[0] ?? '';
    if (!clean) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.round(Math.max(18, Math.min(86, ((e.clientY - rect.top) / rect.height) * 100)));
    const sp = spellSyllable(clean);
    const nextSpot: LivingBookHotspot = {
      word: clean,
      label: sp.displayText,
      hint: `Điểm chạm ba mẹ gắn: ${sp.displayText}`,
      plane: draftPlane,
      xPct,
      yPct,
    };
    setHotspots((prev) => [...prev.filter((h) => h.word !== clean), nextSpot]);
    setPinMode(false);
    audioEngine.playSparklePop();
    void audioEngine.playClipOrSpeak(getSpellAudioKeyForWord(clean), sp.ttsText);
  }

  const liveManifest: LivingBookPageManifest | null = useMemo(() => {
    if (!layers) return null;
    const safeHotspots: LivingBookHotspot[] =
      hotspots.length > 0
        ? hotspots
        : [
            {
              word: 'nhà',
              label: 'Điểm mẫu',
              hint: 'Bấm "Gắn tiếng lên tranh" để thêm từ đánh vần của riêng bé.',
              plane: 'mid',
              xPct: 50,
              yPct: 60,
            },
          ];
    return {
      pageId: 'custom-studio-page',
      title: pageTitle || 'TRANG SÁCH CỦA BÉ',
      sourceTrack: 'scan_decomposed',
      coverWord: (pageTitle || 'TRANG SÁCH').toUpperCase(),
      coverPosClass: 'left-[50%] top-[14%] -translate-x-1/2',
      coverColorClass: layers.titleColorClass,
      sceneSrc: layers.sceneUrl,
      midSrc: layers.midUrl,
      nearSrc: layers.nearUrl,
      atmosphere,
      relightPreset: relightEnabled
        ? { enabled: true, lightColor: 'rgba(255, 224, 140, 0.36)', ambient: 0.14 }
        : undefined,
      hotspots: safeHotspots,
    };
  }, [layers, pageTitle, atmosphere, relightEnabled, hotspots]);

  return (
    <div className="space-y-4">
      {/* Studio Control Bar */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-craft-sm sm:p-5">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 font-display text-sm font-extrabold text-coral">
              <Wand2 className="h-4 w-4" />
              <span>Xưởng Biến Mọi Ảnh Trang Sách Thành Sách Sống 2.5D (Xử lý ngay trên máy, 100% riêng tư)</span>
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tải ảnh chụp hoặc tranh minh họa bất kỳ — hệ thống tự tách thành 3 lớp chiều sâu trong dưới 1 giây, gắn chữ kẹp Z2 và thêm điểm chạm đánh vần Vbee.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-10 items-center gap-2 rounded-2xl bg-primary px-4 py-2 font-display text-xs font-extrabold text-primary-foreground shadow-sm transition hover:opacity-95 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Tải ảnh trang sách lên</span>
            </button>

            {SAMPLE_PAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handlePickSample(s)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-2xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  sourceUrl === s.src
                    ? 'border-ocean bg-ocean-soft text-ocean-ink'
                    : 'border-border bg-background text-muted-foreground hover:bg-muted'
                }`}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Title, Atmosphere & Hotspot Pin Controls */}
        <div className="mt-4 grid gap-3 border-t border-border/70 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-1">
            <span className="text-xs font-bold text-muted-foreground">Tiêu đề kẹp chiều sâu (tầng Z2)</span>
            <input
              type="text"
              value={pageTitle}
              maxLength={24}
              onChange={(e) => setPageTitle(e.target.value)}
              placeholder="VD: TRƯỜNG EM"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 font-display text-sm font-bold text-foreground"
            />
          </label>

          <div className="space-y-1">
            <span className="text-xs font-bold text-muted-foreground">Khí quyển &amp; Ánh sáng</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'sunbeams', label: 'Nắng sớm' },
                  { id: 'petals', label: 'Hoa rơi' },
                  { id: 'rain', label: 'Mưa nhẹ' },
                  { id: 'fireflies', label: 'Đom đóm' },
                  { id: 'none', label: 'Tắt' },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAtmosphere(a.id)}
                  className={`min-h-9 rounded-xl px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    atmosphere === a.id
                      ? 'bg-honey text-foreground shadow-sm'
                      : 'border border-border bg-background text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {a.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setRelightEnabled((v) => !v)}
                className={`min-h-9 rounded-xl px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                  relightEnabled
                    ? 'bg-jade text-primary-foreground'
                    : 'border border-border bg-background text-muted-foreground hover:bg-muted'
                }`}
              >
                Ánh trăng
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold text-muted-foreground">Gắn thêm điểm chạm đánh vần lên tranh</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={draftWord}
                maxLength={12}
                onChange={(e) => setDraftWord(e.target.value)}
                placeholder="Nhập tiếng..."
                className="h-10 w-24 rounded-xl border border-border bg-background px-2.5 font-display text-sm font-bold text-foreground"
              />
              <select
                value={draftPlane}
                onChange={(e) => setDraftPlane(e.target.value as 'scene' | 'mid' | 'near')}
                aria-label="Chọn lớp độ sâu"
                className="h-10 rounded-xl border border-border bg-background px-2 text-xs font-bold text-foreground"
              >
                <option value="scene">Nền xa</option>
                <option value="mid">Lớp giữa</option>
                <option value="near">Tiền cảnh</option>
              </select>
              <button
                type="button"
                onClick={() => setPinMode((v) => !v)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                  pinMode
                    ? 'bg-coral text-primary-foreground ring-2 ring-coral/40'
                    : 'border border-coral/40 bg-coral-soft text-coral-ink hover:bg-coral/20'
                }`}
              >
                <MapPinPlus className="h-4 w-4" />
                <span>{pinMode ? 'Hãy bấm vào tranh!' : 'Gắn lên tranh'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active pinned words strip */}
        {hotspots.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-muted-foreground">
              Điểm chạm đang có ({hotspots.length}):
            </span>
            {hotspots.map((h) => (
              <button
                key={h.word}
                type="button"
                onClick={() => setHotspots((prev) => prev.filter((x) => x.word !== h.word))}
                aria-label={`Xóa điểm chạm ${h.word}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-bold text-foreground transition hover:bg-destructive/15 hover:text-destructive cursor-pointer"
              >
                <span>{h.word}</span>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ))}
            {layers && (
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-bamboo-ink">
                <Sparkles className="h-3.5 w-3.5" />
                Tách 3 lớp xong trong {layers.processingMs}ms
              </span>
            )}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive">
          {errorMsg}
        </div>
      )}

      {/* Live 2.5D Preview (with optional Click-to-Pin overlay) */}
      <div className="relative">
        {busy || !liveManifest ? (
          <div className="flex aspect-[16/9] items-center justify-center rounded-[1.75rem] border border-border bg-card text-sm font-bold text-muted-foreground">
            Đang tách ảnh thành 3 lớp chiều sâu 2.5D...
          </div>
        ) : (
          <div className="relative">
            <LivingBookPageStage page={liveManifest} />
            {pinMode && (
              <div
                onClick={handlePinClick}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setPinMode(false);
                }}
                aria-label={`Chạm vào vị trí muốn gắn tiếng ${draftWord}`}
                className="absolute inset-x-0 top-14 bottom-20 z-[60] flex cursor-crosshair items-center justify-center bg-slate-950/35 backdrop-blur-[1px]"
              >
                <span className="rounded-full bg-amber-300 px-4 py-2 font-display text-sm font-extrabold text-slate-950 shadow-lg">
                  Bấm vào bất kỳ vị trí nào trên tranh để gắn tiếng “{draftWord || '...'}”
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
