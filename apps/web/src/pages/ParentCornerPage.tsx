import { AppShell } from '@/components/layout/AppShell';
import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import {
  DIGRAPH_CATALOG,
  findLessonById,
  LETTER_CATALOG,
  spellSyllable,
} from '@vanvui/phonics-engine';
import {
  Check,
  Clock,
  Cloud,
  Copy,
  Flame,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  Volume2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;

export function ParentCornerPage() {
  const {
    state,
    syncStatus,
    minutesUsedToday,
    addFamilyWord,
    removeFamilyWord,
    updateParentSettings,
    restoreBySyncCode,
    flushSync,
  } = useAppStore();

  const [newWord, setNewWord] = useState('');
  const [newSentence, setNewSentence] = useState('');
  const [syncInput, setSyncInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem('vanvui_parent_unlocked') === '1';
    } catch {
      return false;
    }
  });
  const [gateAnswer, setGateAnswer] = useState('');
  const [gateError, setGateError] = useState('');
  const gateChallenge = useMemo(() => ({ a: 7, b: 5 }), []);

  const livePreview = useMemo(() => {
    const trimmed = newWord.trim();
    if (!trimmed) return null;
    const syllables = trimmed.split(/\s+/).filter(Boolean).slice(0, 4);
    const spelled = syllables.map((s) => spellSyllable(s));
    return {
      display: spelled.map((s) => s.displayText).join(' · '),
      tts: spelled.map((s) => s.ttsText).join(' '),
    };
  }, [newWord]);

  const masteredCount = useMemo(
    () => Object.values(state.mastery).filter((m) => m.box >= 3).length,
    [state.mastery]
  );

  const uniqueWordsCount = useMemo(() => {
    const set = new Set<string>();
    for (const s of state.sessions) {
      for (const w of s.wordsPracticed) set.add(w);
    }
    return set.size;
  }, [state.sessions]);

  const weekActivity = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i));
      const localIso = toLocalDateStr(d);
      const count = state.sessions.filter((s) => {
        const sLocal = toLocalDateStr(new Date(s.completedAt));
        return sLocal === localIso || s.completedAt.startsWith(localIso);
      }).length;
      return {
        date: localIso,
        label: DAY_LABELS[d.getDay()] ?? 'T2',
        count,
      };
    });
  }, [state.sessions]);

  async function handleAddWord(e: React.FormEvent) {
    e.preventDefault();
    if (!newWord.trim()) return;
    await addFamilyWord(newWord.trim(), newSentence.trim(), 'Gia đình');
    toast.success(`Đã thêm từ "${newWord.trim()}" vào Kho chữ của bé!`);
    setNewWord('');
    setNewSentence('');
  }

  async function handleCopyCode() {
    if (!state.syncCode) return;
    try {
      await navigator.clipboard.writeText(state.syncCode);
      setCopied(true);
      toast.success(`Đã sao chép Mã gia đình ${state.syncCode}`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.info(`Mã gia đình của ba mẹ: ${state.syncCode}`);
    }
  }

  async function handleRestoreSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!syncInput.trim()) return;
    const ok = await restoreBySyncCode(syncInput.trim());
    if (ok) {
      toast.success('Đã đồng bộ tiến độ gia đình thành công!');
      setSyncInput('');
    } else {
      toast.error('Không tìm thấy Mã gia đình này. Ba mẹ kiểm tra lại mã giúp nhé.');
    }
  }

  if (!unlocked) {
    return (
      <AppShell>
        <div className="mx-auto max-w-md py-8">
          <Card className="p-6 sm:p-8">
            <Badge variant="ocean">Cổng Ba Mẹ</Badge>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-foreground">
              Xác nhận người lớn
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Để tránh bé vô tình đổi cài đặt, ba mẹ giải phép tính nhỏ bên dưới nhé.
            </p>
            <div className="mt-4 rounded-2xl bg-muted/70 p-4 text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums text-foreground">
                {gateChallenge.a} + {gateChallenge.b} = ?
              </p>
            </div>
            <form
              className="mt-4 space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (Number(gateAnswer.trim()) === gateChallenge.a + gateChallenge.b) {
                  try {
                    window.sessionStorage.setItem('vanvui_parent_unlocked', '1');
                  } catch {
                    // ignore
                  }
                  setUnlocked(true);
                } else {
                  setGateError('Kết quả chưa đúng, ba mẹ thử lại nhé.');
                }
              }}
            >
              <Input
                type="number"
                inputMode="numeric"
                placeholder="Nhập kết quả..."
                value={gateAnswer}
                onChange={(e) => {
                  setGateAnswer(e.target.value);
                  setGateError('');
                }}
                aria-label="Đáp án mở Góc Ba Mẹ"
              />
              {gateError ? <p className="text-sm font-semibold text-coral-ink">{gateError}</p> : null}
              <Button type="submit" variant="ocean" size="lg" className="w-full">
                Mở Góc Ba Mẹ
              </Button>
            </form>
          </Card>
        </div>
      </AppShell>
    );
  }

  const buddy = getBuddyMeta(state.profile?.avatarId);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <Badge variant="ocean">Góc Ba Mẹ · Đã mở khóa</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-foreground">
              Theo dõi hành trình đánh vần của bé {state.profile?.displayName ?? ''}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Không quảng cáo · Không thu thập email/SĐT · Đồng bộ trực tuyến an toàn bằng Mã gia đình.
            </p>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={() => void flushSync()}>
            <RefreshCw className={cn('h-4 w-4', syncStatus === 'syncing' && 'animate-spin')} />
            <span>
              {syncStatus === 'synced'
                ? 'Đã đồng bộ'
                : syncStatus === 'offline'
                  ? 'Chế độ ngoại tuyến'
                  : 'Đồng bộ ngay'}
            </span>
          </Button>
        </div>

        {/* Child Profile Summary & Switcher (Previously Missing!) */}
        <Card className="flex flex-col items-start justify-between gap-4 border border-border/80 bg-card p-4 shadow-craft-sm sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-center gap-3.5">
            <img
              src={buddy.image}
              alt={buddy.name}
              className="h-14 w-14 shrink-0 rounded-2xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
            />
            <div>
              <p className="font-display text-base font-extrabold text-foreground">
                {state.profile
                  ? `Hồ sơ đang học: Bé ${state.profile.displayName} (${state.profile.ageYears} tuổi)`
                  : 'Chưa tạo hồ sơ riêng cho bé'}
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                Bạn đồng hành: {buddy.name} · Nhịp học:{' '}
                {state.curriculumTrack === 'sgk_full'
                  ? 'Chuẩn bị Lớp 1 (125 bài)'
                  : 'Làm quen 3–5 tuổi (23 bài)'}
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 rounded-xl">
            <Link to="/bat-dau">
              {state.profile ? 'Đổi / tạo hồ sơ bé khác' : 'Tạo hồ sơ cho bé'}
            </Link>
          </Button>
        </Card>

        {/* Mindvalley-inspired 4 KPI Stat Cards (tabular-nums, non-color-only) */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <span>Tổng sao</span>
              <Star className="h-4 w-4 text-honey fill-honey" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {state.profile?.totalStars ?? 0}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Tích lũy qua bài học</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <span>Tiếng đã luyện</span>
              <Check className="h-4 w-4 text-bamboo" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {uniqueWordsCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Từ vựng đánh vần</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <span>Âm làm chủ</span>
              <Flame className="h-4 w-4 text-coral" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {masteredCount}/40
            </p>
            <p className="mt-1 text-xs text-muted-foreground">29 chữ + 11 phụ âm ghép</p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <span>Hôm nay</span>
              <Clock className="h-4 w-4 text-ocean" />
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-foreground">
              {minutesUsedToday}/{state.settings.dailyLimitMinutes}p
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Giới hạn bảo vệ mắt</p>
          </Card>
        </div>

        {/* 7-Day Accessible Streak + Recent Activity Feed (Mindvalley + Finch Hybrid) */}
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Chuỗi 7 ngày gần nhất</CardTitle>
              <CardDescription>Mỗi ô hiển thị số bài hoàn thành và dấu tích (dễ đọc kể cả khi không phân biệt màu).</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-2">
                {weekActivity.map((day) => {
                  const active = day.count > 0;
                  return (
                    <div
                      key={day.date}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-2xl border py-3 text-center',
                        active
                          ? 'border-bamboo/40 bg-bamboo-soft text-bamboo-ink'
                          : 'border-border bg-muted/50 text-muted-foreground'
                      )}
                    >
                      <span className="font-display text-xs font-bold">{day.label}</span>
                      <span className="mt-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-card font-display text-xs font-extrabold tabular-nums shadow-craft-sm">
                        {active ? <Check className="h-4 w-4 text-bamboo" /> : '0'}
                      </span>
                      <span className="mt-1 text-[10px] font-bold tabular-nums">{day.count} bài</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Nhật ký học gần đây của bé</CardTitle>
              <CardDescription>Ghi lại các bài học nhỏ và những tiếng bé vừa tự ghép thành công.</CardDescription>
            </CardHeader>
            <CardContent>
              {state.sessions.length === 0 ? (
                <p className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
                  Bé chưa hoàn thành bài học nào hôm nay. Hãy cùng bé mở bài đầu tiên ở Lộ trình nhé!
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {state.sessions.slice(0, 5).map((s) => {
                    const meta = findLessonById(s.lessonId);
                    return (
                      <li
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/70 bg-background/70 px-4 py-3"
                      >
                        <div>
                          <p className="font-display text-sm font-bold text-foreground">
                            {meta?.title ?? s.lessonId}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Đã đánh vần: <strong className="text-foreground">{s.wordsPracticed.join(' · ')}</strong>
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                          <Badge variant="honey">+{s.starsEarned} sao</Badge>
                          <Badge variant="bamboo">{s.accuracyPct}%</Badge>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Mastery Heatmap: 29 Letters + 11 Digraphs (Clear Human Labels + Non-Color-Only Encoding) */}
        <Card>
          <CardHeader>
            <CardTitle>Bản đồ Mức làm chủ 29 Chữ cái &amp; 11 Phụ âm ghép</CardTitle>
            <CardDescription>
              Mới (chưa học) · Quen (đang làm quen) · Thuộc (đã nắm chắc) — hiển thị rõ cả chữ lẫn màu.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {[...LETTER_CATALOG.map((l) => l.letter), ...DIGRAPH_CATALOG.map((d) => d.digraph)].map((symbol) => {
                const box = state.mastery[symbol]?.box ?? 0;
                const statusLabel = box >= 3 ? 'Thuộc' : box >= 1 ? 'Quen' : 'Mới';
                return (
                  <div
                    key={symbol}
                    className={cn(
                      'flex flex-col items-center justify-center rounded-xl border py-2 text-center',
                      box >= 3
                        ? 'border-bamboo/40 bg-bamboo-soft text-bamboo-ink'
                        : box >= 1
                          ? 'border-honey/45 bg-honey-soft text-honey-ink'
                          : 'border-border bg-muted/45 text-muted-foreground'
                    )}
                  >
                    <span className="font-display text-base font-extrabold leading-tight">{symbol}</span>
                    <span className="text-[10px] font-bold">{statusLabel}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Custom Family Word Builder + Screen-Time & Sync Controls */}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Thêm Từ Gia Đình cho bé</CardTitle>
              <CardDescription>
                Nhập tên gọi ở nhà, tên ông bà hoặc món bé yêu thích — hệ thống tự động phân tách cách đánh vần chuẩn.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleAddWord} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="custom-word">Từ Tiếng Việt (1–3 tiếng)</Label>
                  <Input
                    id="custom-word"
                    placeholder="Ví dụ: bưởi, cún, bánh mì, giếng..."
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    maxLength={24}
                  />
                </div>

                {livePreview ? (
                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-ocean-soft/70 px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ocean-ink">
                        Đánh vần chuẩn:
                      </p>
                      <p className="font-display text-sm font-bold text-foreground">
                        {livePreview.display}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Nghe thử từ vừa nhập"
                      onClick={() => void audioEngine.speakVietnamese(livePreview.tts)}
                    >
                      <Volume2 className="h-4 w-4" />
                    </Button>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="custom-sentence">Câu gợi ý ngắn (tùy chọn)</Label>
                  <Input
                    id="custom-sentence"
                    placeholder="Ví dụ: Ông ngoại trồng cây bưởi trước sân."
                    value={newSentence}
                    onChange={(e) => setNewSentence(e.target.value)}
                    maxLength={120}
                  />
                </div>

                <Button type="submit" variant="default" className="w-full" disabled={!newWord.trim()}>
                  <Plus className="h-4 w-4" />
                  <span>Lưu vào Kho chữ của bé</span>
                </Button>
              </form>

              {state.customWords.length > 0 ? (
                <ul className="space-y-2 pt-2">
                  {state.customWords.map((cw) => (
                    <li
                      key={cw.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/70 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <span className="font-display text-base font-extrabold text-coral">{cw.word}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{cw.displaySpelling}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Xóa từ ${cw.word}`}
                        onClick={() => void removeFamilyWord(cw.id)}
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Bảo vệ mắt, Giọng đọc &amp; Đồng bộ Mã gia đình</CardTitle>
              <CardDescription>
                Cài đặt được đồng bộ trực tuyến an toàn theo Mã gia đình ẩn danh, không cần đăng nhập.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Screen-time cap */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Nhắc nghỉ mắt mỗi ngày</Label>
                  <span className="font-display text-sm font-extrabold tabular-nums text-coral-ink">
                    {state.settings.dailyLimitMinutes} phút
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[10, 15, 20, 30].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => void updateParentSettings({ dailyLimitMinutes: min })}
                      className={cn(
                        'min-h-11 rounded-xl font-display text-sm font-bold tabular-nums cursor-pointer',
                        state.settings.dailyLimitMinutes === min
                          ? 'tile-ocean-solid tile-tactile'
                          : 'border border-border bg-card text-foreground'
                      )}
                    >
                      {min}p
                    </button>
                  ))}
                </div>
              </div>

              {/* Regional Voice & Independent Volume Controls (Teacher + Praise) */}
              <div className="space-y-4 rounded-2xl border border-honey/35 bg-honey-soft/35 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-extrabold text-foreground">
                      Giọng đọc Vùng miền &amp; Âm lượng riêng biệt
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Chọn giọng Miền Bắc (Cô Huyền) hoặc Miền Nam (Cô Mai) và chỉnh âm lượng riêng cho từng giọng (20%–100%).
                    </p>
                  </div>
                  <Badge variant="bamboo">Bắc · Nam</Badge>
                </div>

                {/* Role 1: Teacher (Letters, Words, Spelling, Rimes) */}
                <div className="space-y-2.5 rounded-xl border border-border/70 bg-card/90 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-ocean-ink">1. Giọng Giảng bài &amp; Đánh vần</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs"
                      onClick={() => void audioEngine.playClipOrSpeak('spell/bo-huyen', 'bờ o bo. huyền bò.')}
                    >
                      <Volume2 className="h-3.5 w-3.5 text-ocean" />
                      <span>Nghe thử</span>
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['north', 'Miền Bắc · Cô Huyền'],
                        ['south', 'Miền Nam · Cô Mai'],
                      ] as const
                    ).map(([region, label]) => (
                      <button
                        key={region}
                        type="button"
                        onClick={() => {
                          audioEngine.setVoicePreferences({ teacherRegion: region });
                          void updateParentSettings({ teacherRegion: region });
                          void audioEngine.playClipOrSpeak('spell/bo-huyen', 'bờ o bo. huyền bò.');
                        }}
                        className={cn(
                          'min-h-11 rounded-xl px-2.5 py-2 font-display text-xs font-bold transition-colors cursor-pointer sm:text-sm',
                          state.settings.teacherRegion === region
                            ? 'tile-ocean-solid tile-tactile'
                            : 'border border-border bg-card text-foreground hover:bg-muted'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-muted-foreground">Âm lượng giọng đánh vần</span>
                      <span className="font-display font-extrabold tabular-nums text-ocean-ink">
                        {Math.min(100, Math.round((state.settings.teacherVolume ?? 1.0) * 100))}%
                      </span>
                    </div>
                    <Slider
                      min={0.2}
                      max={1.0}
                      step={0.05}
                      value={[Math.min(1.0, state.settings.teacherVolume ?? 1.0)]}
                      onValueChange={([v]) => {
                        if (typeof v === 'number') {
                          audioEngine.setVoicePreferences({ teacherVolume: v });
                          void updateParentSettings({ teacherVolume: v });
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Role 2: Praise & Buddy */}
                <div className="space-y-2.5 rounded-xl border border-border/70 bg-card/90 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-coral-ink">2. Giọng Khen ngợi &amp; Cổ vũ bé</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs"
                      onClick={() => void audioEngine.playPraise('correct')}
                    >
                      <Volume2 className="h-3.5 w-3.5 text-coral" />
                      <span>Nghe thử</span>
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['north', 'Miền Bắc · Cô Huyền'],
                        ['south', 'Miền Nam · Cô Mai'],
                      ] as const
                    ).map(([region, label]) => (
                      <button
                        key={region}
                        type="button"
                        onClick={() => {
                          audioEngine.setVoicePreferences({ praiseRegion: region });
                          void updateParentSettings({ praiseRegion: region });
                          void audioEngine.playPraise('correct');
                        }}
                        className={cn(
                          'min-h-11 rounded-xl px-2.5 py-2 font-display text-xs font-bold transition-colors cursor-pointer sm:text-sm',
                          state.settings.praiseRegion === region
                            ? 'tile-coral-solid tile-tactile'
                            : 'border border-border bg-card text-foreground hover:bg-muted'
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-muted-foreground">Âm lượng giọng khen ngợi</span>
                      <span className="font-display font-extrabold tabular-nums text-coral-ink">
                        {Math.min(100, Math.round((state.settings.praiseVolume ?? 1.0) * 100))}%
                      </span>
                    </div>
                    <Slider
                      min={0.2}
                      max={1.0}
                      step={0.05}
                      value={[Math.min(1.0, state.settings.praiseVolume ?? 1.0)]}
                      onValueChange={([v]) => {
                        if (typeof v === 'number') {
                          audioEngine.setVoicePreferences({ praiseVolume: v });
                          void updateParentSettings({ praiseVolume: v });
                        }
                      }}
                    />
                  </div>
                </div>

                <Button asChild variant="honey" size="sm" className="w-full sm:w-auto">
                  <Link to="/kiem-dinh-am-thanh">Nghe thử &amp; kiểm tra giọng đọc</Link>
                </Button>
              </div>

              {/* Voice speed */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Tốc độ giọng đọc Tiếng Việt</Label>
                  <span className="font-display text-sm font-bold tabular-nums text-muted-foreground">
                    {Math.abs(state.settings.audioSpeed - 1.0) < 0.015
                      ? '1.00x (Chuẩn mầm non)'
                      : `${state.settings.audioSpeed.toFixed(2)}x`}
                  </span>
                </div>
                <Slider
                  min={0.9}
                  max={1.15}
                  step={0.05}
                  value={[Math.max(0.9, state.settings.audioSpeed)]}
                  onValueChange={([v]) => {
                    if (typeof v === 'number') void updateParentSettings({ audioSpeed: v });
                  }}
                />
              </div>

              {/* Phonetic hints toggle */}
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-muted/60 px-4 py-3">
                <div>
                  <p className="font-display text-sm font-bold text-foreground">Hiện gợi ý tách âm vị</p>
                  <p className="text-xs text-muted-foreground">Hiển thị chuỗi “bờ · o · bo · huyền · bò” dưới khối chữ.</p>
                </div>
                <Switch
                  checked={state.settings.showPhoneticHints}
                  onCheckedChange={(checked) => void updateParentSettings({ showPhoneticHints: checked })}
                />
              </div>

              {/* Family Sync Code */}
              <div className="rounded-2xl border border-ocean/25 bg-ocean-soft/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ocean-ink">
                      <Cloud className="h-4 w-4" /> Mã gia đình ẩn danh
                    </p>
                    <p className="mt-1 whitespace-nowrap font-display text-2xl font-extrabold tracking-wider text-foreground">
                      {state.syncCode ?? 'Chưa khởi tạo'}
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => void handleCopyCode()}>
                    {copied ? <Check className="h-4 w-4 text-bamboo" /> : <Copy className="h-4 w-4" />}
                    <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                  </Button>
                </div>

                <form onSubmit={handleRestoreSubmit} className="mt-3 flex gap-2">
                  <Input
                    placeholder="VD: GA-4829"
                    value={syncInput}
                    onChange={(e) => setSyncInput(e.target.value.toUpperCase())}
                    aria-label="Nhập Mã gia đình để khôi phục"
                  />
                  <Button type="submit" variant="ocean" size="sm" className="shrink-0">
                    Tải về
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
