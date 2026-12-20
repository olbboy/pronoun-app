import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  ArrowLeft,
  Check,
  Copy,
  Headphones,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

interface AuditionSample {
  id: string;
  label: string;
  categoryKey: string;
  displayText: string;
  isPraise: boolean;
}

interface AuditionVoice {
  id: string;
  engine: string;
  voiceCode: string;
  label: string;
  badge: string;
  accent: string;
  note: string;
  clips: Record<string, string>;
  durations: Record<string, number>;
}

interface AuditionManifest {
  generatedAt: string;
  samples: AuditionSample[];
  voices: AuditionVoice[];
}

interface CatalogCategory {
  id: string;
  label: string;
  count: number;
}

interface CatalogItem {
  key: string;
  category: string;
  role: 'teacher' | 'buddy';
  text: string;
  rawWord: string | null;
  rawRime: string | null;
  segments: string[];
}

interface LiveCatalog {
  generatedAt: string;
  total: number;
  categories: CatalogCategory[];
  items: CatalogItem[];
}

interface LiveManifest {
  pipeline?: string;
  engine?: string;
  voice?: string;
  version?: string;
  regions?: Record<
    'north' | 'south',
    {
      id: 'north' | 'south';
      label: string;
      voiceName: string;
      durations?: Record<string, number>;
      clips: Record<string, string>;
    }
  >;
  durations?: Record<string, number>;
  clips: Record<string, string>;
}

type ClipVerdict = 'pass' | 'fail';

interface ClipReview {
  verdict: ClipVerdict;
  tags: string[];
  note: string;
}

interface QaPersistedState {
  selectedVoices: Record<string, string>; // sampleId -> voiceId
  reviews: Record<string, ClipReview>; // clipKey -> review
  preferredSpeed: number;
}

const STORAGE_KEY = 'vanvui_audio_qa_v1';

const DEFECT_TAGS = [
  'Giọng máy/rè',
  'Sai dấu/nguyên âm',
  'Mất âm đầu',
  'Nhanh quá',
  'Chậm quá',
  'Thiếu cảm xúc',
] as const;

function loadPersisted(): QaPersistedState {
  if (typeof window === 'undefined') {
    return { selectedVoices: {}, reviews: {}, preferredSpeed: 1.0 };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QaPersistedState>;
      return {
        selectedVoices: parsed.selectedVoices ?? {},
        reviews: parsed.reviews ?? {},
        preferredSpeed: typeof parsed.preferredSpeed === 'number' ? parsed.preferredSpeed : 1.0,
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return { selectedVoices: {}, reviews: {}, preferredSpeed: 1.0 };
}

export function AudioAuditStudioPage() {
  const [audition, setAudition] = useState<AuditionManifest | null>(null);
  const [catalog, setCatalog] = useState<LiveCatalog | null>(null);
  const [liveManifest, setLiveManifest] = useState<LiveManifest | null>(null);
  const [loading, setLoading] = useState(true);

  const [qa, setQa] = useState<QaPersistedState>(loadPersisted);
  const [activeRegion, setActiveRegion] = useState<'north' | 'south'>('north');
  const [activeCategory, setActiveCategory] = useState<string>('letters');
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'pass' | 'fail'>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [sequenceLabel, setSequenceLabel] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const seqTokenRef = useRef(0);
  const speedRef = useRef(qa.preferredSpeed);
  speedRef.current = qa.preferredSpeed;

  const ensureAuditAudio = useCallback(() => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(qa));
    } catch {
      // non-fatal
    }
  }, [qa]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/audio-audition/audition-manifest.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? (r.json() as Promise<AuditionManifest>) : null))
        .catch(() => null),
      fetch('/audio/catalog.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? (r.json() as Promise<LiveCatalog>) : null))
        .catch(() => null),
      fetch('/audio/manifest.json', { cache: 'no-cache' })
        .then((r) => (r.ok ? (r.json() as Promise<LiveManifest>) : null))
        .catch(() => null),
    ]).then(([aud, cat, man]) => {
      if (!active) return;
      setAudition(aud);
      setCatalog(cat);
      setLiveManifest(man);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const stopPlayback = useCallback(() => {
    seqTokenRef.current += 1;
    if (cleanupRef.current) {
      const cleanup = cleanupRef.current;
      cleanupRef.current = null;
      cleanup();
    } else if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    setPlayingId(null);
    setSequenceLabel(null);
  }, []);

  useEffect(() => () => stopPlayback(), [stopPlayback]);

  const playUrlOnce = useCallback(
    (url: string, id: string, token: number): Promise<boolean> => {
      return new Promise((resolve) => {
        if (token !== seqTokenRef.current) {
          resolve(false);
          return;
        }
        if (cleanupRef.current) {
          const prevCleanup = cleanupRef.current;
          cleanupRef.current = null;
          prevCleanup();
        }
        const el = ensureAuditAudio();
        const effectiveRate = Math.abs(speedRef.current - 1.0) < 0.015 ? 1.0 : speedRef.current;
        el.defaultPlaybackRate = effectiveRate;
        el.playbackRate = effectiveRate;
        el.src = url;
        setPlayingId(id);

        let settled = false;
        const finish = (ok: boolean, pauseEl = false) => {
          if (settled) return;
          settled = true;
          el.removeEventListener('ended', onEnd);
          el.removeEventListener('error', onErr);
          if (pauseEl) {
            try {
              el.pause();
            } catch {
              // ignore
            }
          }
          if (cleanupRef.current === stopHandler) cleanupRef.current = null;
          if (token === seqTokenRef.current) setPlayingId(null);
          resolve(ok);
        };
        const stopHandler = () => finish(false, true);
        const onEnd = () => finish(true);
        const onErr = () => finish(false);
        cleanupRef.current = stopHandler;
        el.addEventListener('ended', onEnd, { once: true });
        el.addEventListener('error', onErr, { once: true });
        el.play().catch(() => finish(false));
      });
    },
    [ensureAuditAudio]
  );

  const handlePlaySingle = useCallback(
    async (url: string, id: string) => {
      stopPlayback();
      const token = seqTokenRef.current;
      await playUrlOnce(url, id, token);
    },
    [playUrlOnce, stopPlayback]
  );

  const handlePlaySequence = useCallback(
    async (items: Array<{ id: string; url: string }>, label: string, gapMs = 650) => {
      stopPlayback();
      const token = seqTokenRef.current;
      setSequenceLabel(label);
      for (let i = 0; i < items.length; i++) {
        if (token !== seqTokenRef.current) break;
        const item = items[i]!;
        await playUrlOnce(item.url, item.id, token);
        if (token !== seqTokenRef.current) break;
        if (i < items.length - 1) {
          await new Promise<void>((r) => window.setTimeout(r, gapMs));
        }
      }
      if (token === seqTokenRef.current) {
        setSequenceLabel(null);
        setPlayingId(null);
      }
    },
    [playUrlOnce, stopPlayback]
  );

  function selectVoiceForSample(sampleId: string, voiceId: string) {
    setQa((prev) => ({
      ...prev,
      selectedVoices: { ...prev.selectedVoices, [sampleId]: voiceId },
    }));
  }

  function applyVoiceToAllTeacherSamples(voiceId: string) {
    if (!audition) return;
    setQa((prev) => {
      const next = { ...prev.selectedVoices };
      for (const s of audition.samples) {
        if (!s.isPraise) next[s.id] = voiceId;
      }
      return { ...prev, selectedVoices: next };
    });
    const label = audition.voices.find((v) => v.id === voiceId)?.label ?? voiceId;
    toast.success(`Đã chọn "${label}" cho toàn bộ hạng mục giảng bài!`);
  }

  function setVerdict(key: string, verdict: ClipVerdict) {
    setQa((prev) => {
      const existing = prev.reviews[key];
      if (existing?.verdict === verdict) {
        const next = { ...prev.reviews };
        delete next[key];
        return { ...prev, reviews: next };
      }
      return {
        ...prev,
        reviews: {
          ...prev.reviews,
          [key]: {
            verdict,
            tags: existing?.tags ?? [],
            note: existing?.note ?? '',
          },
        },
      };
    });
  }

  function toggleDefectTag(key: string, tag: string) {
    setQa((prev) => {
      const cur = prev.reviews[key] ?? { verdict: 'fail' as const, tags: [], note: '' };
      const has = cur.tags.includes(tag);
      return {
        ...prev,
        reviews: {
          ...prev.reviews,
          [key]: {
            ...cur,
            verdict: 'fail',
            tags: has ? cur.tags.filter((t) => t !== tag) : [...cur.tags, tag],
          },
        },
      };
    });
  }

  function setClipNote(key: string, note: string) {
    setQa((prev) => {
      const cur = prev.reviews[key] ?? { verdict: 'fail' as const, tags: [], note: '' };
      return {
        ...prev,
        reviews: {
          ...prev.reviews,
          [key]: { ...cur, note },
        },
      };
    });
  }

  const categoryItems = useMemo(() => {
    if (!catalog) return [];
    return catalog.items.filter((item) => {
      if (item.category !== activeCategory) return false;
      const rev = qa.reviews[item.key];
      if (filterMode === 'pending') return !rev;
      if (filterMode === 'pass') return rev?.verdict === 'pass';
      if (filterMode === 'fail') return rev?.verdict === 'fail';
      return true;
    });
  }, [catalog, activeCategory, qa.reviews, filterMode]);

  const stats = useMemo(() => {
    const entries = Object.entries(qa.reviews);
    const passCount = entries.filter(([, r]) => r.verdict === 'pass').length;
    const failCount = entries.filter(([, r]) => r.verdict === 'fail').length;
    const chosenCount = Object.keys(qa.selectedVoices).length;
    return { passCount, failCount, chosenCount };
  }, [qa.reviews, qa.selectedVoices]);

  async function handleCopyReport() {
    const lines: string[] = [];
    lines.push('## Báo cáo kiểm định âm thanh Vần Vui');
    lines.push(`- Tốc độ nghe thử ưa thích: **${qa.preferredSpeed.toFixed(2)}x**`);
    lines.push('');

    if (audition && Object.keys(qa.selectedVoices).length > 0) {
      lines.push('### 1. Giọng đọc đã chọn theo từng hạng mục');
      for (const sample of audition.samples) {
        const vid = qa.selectedVoices[sample.id];
        if (!vid) continue;
        const v = audition.voices.find((x) => x.id === vid);
        lines.push(`- **${sample.label}**: \`${vid}\` (${v?.label ?? vid} — ${v?.voiceCode ?? ''})`);
      }
      lines.push('');
    }

    const failed = Object.entries(qa.reviews).filter(([, r]) => r.verdict === 'fail');
    lines.push(`### 2. Tổng hợp chấm 294 file (${stats.passCount} Đạt · ${failed.length} Lỗi)`);
    if (failed.length === 0) {
      lines.push('- Chưa có clip nào bị đánh dấu Lỗi.');
    } else {
      for (const [key, rev] of failed) {
        const tagText = rev.tags.length > 0 ? ` [${rev.tags.join(', ')}]` : '';
        const noteText = rev.note.trim() ? ` — ${rev.note.trim()}` : '';
        lines.push(`- \`${key}\`${tagText}${noteText}`);
      }
    }

    const report = lines.join('\n');
    try {
      await navigator.clipboard.writeText(report);
      toast.success('Đã sao chép báo cáo kiểm định! Dán thẳng vào khung chat để AI xử lý ngay.');
    } catch {
      toast.error('Không truy cập được clipboard — bạn hãy cho phép quyền clipboard nhé.');
    }
  }

  return (
    <div className="min-h-dvh bg-background pb-28 text-foreground">
      {/* Top Sticky Studio Header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="icon" aria-label="Về Góc Ba Mẹ">
              <Link to="/phu-huynh">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <Headphones className="h-5 w-5 text-coral" />
                <h1 className="font-display text-lg font-extrabold sm:text-xl">
                  Phòng Nghe Thử &amp; Kiểm Định Âm Thanh
                </h1>
              </div>
              <p className="text-xs text-muted-foreground">
                So sánh trực tiếp 8 giọng mộc (96kbps, không EQ/nén) và kiểm định từng hạng mục trong 294 clip.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Speed Tester */}
            <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-2">
              <span className="font-display text-xs font-bold text-muted-foreground">Tốc độ phát:</span>
              <div className="w-24 sm:w-28">
                <Slider
                  min={0.75}
                  max={1.15}
                  step={0.05}
                  value={[qa.preferredSpeed]}
                  onValueChange={([v]) => {
                    if (typeof v === 'number') {
                      setQa((prev) => ({ ...prev, preferredSpeed: v }));
                    }
                  }}
                />
              </div>
              <span className="w-11 text-right font-display text-xs font-extrabold tabular-nums text-coral-ink">
                {qa.preferredSpeed.toFixed(2)}x
              </span>
            </div>

            {sequenceLabel || playingId ? (
              <Button type="button" variant="destructive" size="sm" onClick={stopPlayback}>
                <Square className="h-4 w-4 fill-current" />
                <span>Dừng phát</span>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {loading ? (
          <Card className="p-10 text-center">
            <p className="font-display text-base font-bold text-muted-foreground">
              Đang tải danh sách giọng thử và 294 file âm thanh...
            </p>
          </Card>
        ) : (
          <Tabs defaultValue="ab-compare" className="space-y-6">
            <TabsList className="grid w-full max-w-2xl grid-cols-2">
              <TabsTrigger value="ab-compare">
                1. So sánh &amp; Chọn Giọng A/B ({audition?.voices.length ?? 0} giọng)
              </TabsTrigger>
              <TabsTrigger value="category-audit">
                2. Kiểm định 294 file theo 8 hạng mục
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: A/B VOICE AUDITION */}
            <TabsContent value="ab-compare" className="space-y-5">
              {!audition ? (
                <Card className="p-6">
                  <p className="font-display text-base font-bold text-coral-ink">
                    Chưa thấy gói nghe thử (`/audio-audition/audition-manifest.json`). Chạy `pnpm audio:audition` trước nhé.
                  </p>
                </Card>
              ) : (
                <>
                  {/* Quick Voice Overview Strip */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">Danh sách giọng ứng viên (mộc 96kbps, không EQ/compressor)</CardTitle>
                      <CardDescription>
                        Bấm từng mẫu bên dưới để nghe trực tiếp. Bạn có thể chọn 1 giọng đồng nhất cho tất cả phần giảng bài và chọn riêng (hoặc cùng giọng) cho phần Lời khen.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {audition.voices.map((v) => (
                        <div
                          key={v.id}
                          className="flex flex-col justify-between gap-2 rounded-2xl border border-border bg-muted/30 p-3"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-display text-sm font-extrabold text-foreground">{v.label}</span>
                              <Badge variant={v.engine === 'vieneu' ? 'ocean' : v.engine === 'current' ? 'outline' : 'honey'}>
                                {v.badge}
                              </Badge>
                              <Badge variant="outline">{v.accent}</Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">{v.note}</p>
                          </div>
                          {v.engine !== 'current' ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full justify-center text-xs"
                              onClick={() => applyVoiceToAllTeacherSamples(v.id)}
                            >
                              <Sparkles className="h-3.5 w-3.5 text-coral" />
                              <span>Chọn cho tất cả hạng mục giảng bài</span>
                            </Button>
                          ) : null}
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* 7 Benchmark Category Cards */}
                  {audition.samples.map((sample) => {
                    const chosenVoiceId = qa.selectedVoices[sample.id];
                    const seqItems = audition.voices
                      .map((v) => ({
                        id: `ab:${sample.id}:${v.id}`,
                        url: v.clips[sample.id] ?? '',
                      }))
                      .filter((x) => Boolean(x.url));

                    return (
                      <Card key={sample.id} className="overflow-hidden">
                        <CardHeader className="flex flex-col gap-3 border-b border-border/60 bg-muted/25 pb-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={sample.isPraise ? 'default' : 'ocean'}>{sample.label}</Badge>
                              {chosenVoiceId ? (
                                <Badge variant="bamboo">
                                  Đã chọn: {audition.voices.find((v) => v.id === chosenVoiceId)?.label ?? chosenVoiceId}
                                </Badge>
                              ) : null}
                            </div>
                            <CardTitle className="mt-1.5 text-xl">“{sample.displayText}”</CardTitle>
                          </div>

                          <Button
                            type="button"
                            variant="honey"
                            size="sm"
                            onClick={() =>
                              void handlePlaySequence(seqItems, `Đang phát thử tất cả giọng: ${sample.label}`, 700)
                            }
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>Nghe lần lượt tất cả giọng</span>
                          </Button>
                        </CardHeader>

                        <CardContent className="grid gap-2.5 pt-4 sm:grid-cols-2 lg:grid-cols-3">
                          {audition.voices.map((voice) => {
                            const cellId = `ab:${sample.id}:${voice.id}`;
                            const url = voice.clips[sample.id];
                            const dur = voice.durations[sample.id];
                            const isPlaying = playingId === cellId;
                            const isChosen = chosenVoiceId === voice.id;
                            return (
                              <div
                                key={voice.id}
                                className={cn(
                                  'flex items-center justify-between gap-2 rounded-2xl border p-3 transition-colors',
                                  isPlaying
                                    ? 'border-coral bg-coral-soft/50 ring-2 ring-coral/40'
                                    : isChosen
                                      ? 'border-bamboo bg-bamboo-soft/45'
                                      : 'border-border bg-card'
                                )}
                              >
                                <button
                                  type="button"
                                  disabled={!url}
                                  onClick={() => url && void handlePlaySingle(url, cellId)}
                                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                                >
                                  <span
                                    className={cn(
                                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                                      isPlaying ? 'bg-coral text-white' : 'bg-muted text-foreground hover:bg-honey-soft'
                                    )}
                                  >
                                    <Volume2 className={cn('h-4 w-4', isPlaying && 'animate-pulse')} />
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block truncate font-display text-sm font-extrabold text-foreground">
                                      {voice.label}
                                    </span>
                                    <span className="block text-[11px] font-semibold text-muted-foreground">
                                      {voice.badge} · {voice.accent}
                                      {dur ? ` · ${dur.toFixed(2)}s` : ''}
                                    </span>
                                  </span>
                                </button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant={isChosen ? 'bamboo' : 'outline'}
                                  className="h-9 shrink-0 px-2.5 text-xs"
                                  onClick={() => selectVoiceForSample(sample.id, voice.id)}
                                >
                                  {isChosen ? <Check className="h-3.5 w-3.5" /> : null}
                                  <span>{isChosen ? 'Đã chọn' : 'Chọn'}</span>
                                </Button>
                              </div>
                            );
                          })}
                        </CardContent>
                      </Card>
                    );
                  })}
                </>
              )}
            </TabsContent>

            {/* TAB 2: FULL 294-CLIP CATEGORY AUDIT */}
            <TabsContent value="category-audit" className="space-y-4">
              {!catalog || !liveManifest ? (
                <Card className="p-6">
                  <p className="font-display text-base font-bold text-coral-ink">
                    Không tải được `/audio/catalog.json` hoặc `/audio/manifest.json`.
                  </p>
                </Card>
              ) : (
                <>
                  {/* Category Picker Chips */}
                  <div className="flex flex-wrap gap-2">
                    {catalog.categories.map((cat) => {
                      const catItems = catalog.items.filter((i) => i.category === cat.id);
                      const catFails = catItems.filter((i) => qa.reviews[i.key]?.verdict === 'fail').length;
                      const catPasses = catItems.filter((i) => qa.reviews[i.key]?.verdict === 'pass').length;
                      const active = activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            stopPlayback();
                            setActiveCategory(cat.id);
                          }}
                          className={cn(
                            'inline-flex min-h-11 items-center gap-2 rounded-2xl border px-3.5 py-2 font-display text-sm font-bold transition-colors cursor-pointer',
                            active
                              ? 'border-coral bg-coral text-white shadow-craft-sm'
                              : 'border-border bg-card text-foreground hover:bg-muted'
                          )}
                        >
                          <span>
                            {cat.label} ({cat.count})
                          </span>
                          {catFails > 0 ? (
                            <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              {catFails} lỗi
                            </span>
                          ) : catPasses > 0 ? (
                            <span className="rounded-full bg-bamboo px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              {catPasses} đạt
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  {/* Category Action Toolbar */}
                  <Card className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {liveManifest.regions ? (
                          <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1">
                            {(['north', 'south'] as const).map((rid) => (
                              <button
                                key={rid}
                                type="button"
                                onClick={() => {
                                  stopPlayback();
                                  setActiveRegion(rid);
                                }}
                                className={cn(
                                  'min-h-8 rounded-lg px-3 font-display text-xs font-bold transition-colors cursor-pointer',
                                  activeRegion === rid
                                    ? 'bg-card text-foreground shadow-craft-sm'
                                    : 'text-muted-foreground hover:text-foreground'
                                )}
                              >
                                {liveManifest.regions?.[rid]?.label} ({liveManifest.regions?.[rid]?.voiceName})
                              </button>
                            ))}
                          </div>
                        ) : null}

                        <Button
                          type="button"
                          variant="honey"
                          size="sm"
                          onClick={() => {
                            const seq = categoryItems
                              .map((it) => ({
                                id: `live:${activeRegion}:${it.key}`,
                                url:
                                  liveManifest.regions?.[activeRegion]?.clips?.[it.key] ??
                                  liveManifest.clips[it.key] ??
                                  `/audio/${activeRegion}/${it.key}.mp3`,
                              }))
                              .filter((x) => Boolean(x.url));
                            void handlePlaySequence(seq, `Đang phát hạng mục (${seq.length} file)`, 650);
                          }}
                          disabled={categoryItems.length === 0}
                        >
                          <Play className="h-4 w-4 fill-current" />
                          <span>Phát lần lượt ({categoryItems.length} file)</span>
                        </Button>
                        {sequenceLabel ? (
                          <Badge variant="default">{sequenceLabel}</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Pipeline: <strong className="text-foreground">{liveManifest.pipeline}</strong>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            ['all', 'Tất cả'],
                            ['pending', 'Chưa chấm'],
                            ['pass', 'Đạt'],
                            ['fail', 'Lỗi'],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setFilterMode(mode)}
                            className={cn(
                              'min-h-9 rounded-xl px-3 font-display text-xs font-bold cursor-pointer',
                              filterMode === mode
                                ? 'bg-foreground text-background'
                                : 'border border-border bg-card text-muted-foreground hover:text-foreground'
                            )}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </Card>

                  {/* Clip Grid */}
                  <div className="grid gap-3 md:grid-cols-2">
                    {categoryItems.map((item) => {
                      const url =
                        liveManifest.regions?.[activeRegion]?.clips?.[item.key] ??
                        liveManifest.clips[item.key] ??
                        `/audio/${activeRegion}/${item.key}.mp3`;
                      const dur =
                        liveManifest.regions?.[activeRegion]?.durations?.[item.key] ??
                        liveManifest.durations?.[item.key];
                      const rev = qa.reviews[item.key];
                      const cellId = `live:${activeRegion}:${item.key}`;
                      const isPlaying = playingId === cellId;

                      return (
                        <div
                          key={item.key}
                          className={cn(
                            'rounded-2xl border p-3.5 transition-colors',
                            isPlaying
                              ? 'border-coral bg-coral-soft/45 ring-2 ring-coral/40'
                              : rev?.verdict === 'fail'
                                ? 'border-red-300 bg-red-50/70'
                                : rev?.verdict === 'pass'
                                  ? 'border-bamboo/45 bg-bamboo-soft/35'
                                  : 'border-border bg-card'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <button
                              type="button"
                              onClick={() => void handlePlaySingle(url, cellId)}
                              className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                            >
                              <span
                                className={cn(
                                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                                  isPlaying ? 'bg-coral text-white' : 'bg-muted text-foreground hover:bg-honey-soft'
                                )}
                              >
                                <Volume2 className={cn('h-4 w-4', isPlaying && 'animate-pulse')} />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate font-display text-base font-extrabold text-foreground">
                                  {item.text}
                                </span>
                                <span className="block truncate text-[11px] font-mono text-muted-foreground">
                                  {item.key}
                                  {dur ? ` · ${dur.toFixed(2)}s` : ''}
                                </span>
                              </span>
                            </button>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant={rev?.verdict === 'pass' ? 'bamboo' : 'outline'}
                                className="h-9 px-2.5"
                                aria-label={`Đánh dấu ${item.key} đạt`}
                                onClick={() => setVerdict(item.key, 'pass')}
                              >
                                <ThumbsUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant={rev?.verdict === 'fail' ? 'destructive' : 'outline'}
                                className="h-9 px-2.5"
                                aria-label={`Đánh dấu ${item.key} lỗi`}
                                onClick={() => setVerdict(item.key, 'fail')}
                              >
                                <ThumbsDown className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>

                          {rev?.verdict === 'fail' ? (
                            <div className="mt-3 space-y-2 border-t border-red-200/80 pt-2.5">
                              <div className="flex flex-wrap gap-1.5">
                                {DEFECT_TAGS.map((tag) => {
                                  const on = rev.tags.includes(tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => toggleDefectTag(item.key, tag)}
                                      className={cn(
                                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer',
                                        on
                                          ? 'bg-red-600 text-white'
                                          : 'border border-red-200 bg-white text-red-700 hover:bg-red-100'
                                      )}
                                    >
                                      {tag}
                                    </button>
                                  );
                                })}
                              </div>
                              <Input
                                value={rev.note}
                                onChange={(e) => setClipNote(item.key, e.target.value)}
                                placeholder="Ghi chú cụ thể (vd: đọc bị nhanh, hơi rè cuối âm...)"
                                className="h-9 bg-white text-xs"
                              />
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* Sticky Bottom Audit Summary & Export Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-md shadow-craft-lg">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <Badge variant="ocean">Giọng đã chọn: {stats.chosenCount}/{audition?.samples.length ?? 7}</Badge>
            <Badge variant="bamboo">Đạt: {stats.passCount}</Badge>
            <Badge variant={stats.failCount > 0 ? 'default' : 'outline'}>Lỗi: {stats.failCount}</Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setQa({ selectedVoices: {}, reviews: {}, preferredSpeed: 1.0 });
                toast.info('Đã xóa toàn bộ ghi chú kiểm định.');
              }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Xóa chấm điểm</span>
            </Button>
            <Button type="button" variant="bamboo" size="sm" onClick={() => void handleCopyReport()}>
              <Copy className="h-4 w-4" />
              <span>Sao chép báo cáo kiểm định</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
