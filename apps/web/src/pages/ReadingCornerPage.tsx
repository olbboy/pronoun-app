import { AppShell } from '@/components/layout/AppShell';
import { InteractiveReadingCard } from '@/components/phonics/InteractiveReadingCard';
import { SpellingDrillCard } from '@/components/phonics/SpellingDrillCard';
import { SynthesisMatrixBoard } from '@/components/phonics/SynthesisMatrixBoard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getLivingBookPage } from '@/data/livingBookPages';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  READING_PASSAGES,
  SPELLING_DRILLS,
  SYNTHESIS_MATRICES,
} from '@vanvui/phonics-engine';
import { ArrowRight, BookOpenText, Grid2x2, HelpCircle, PencilLine, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const WEEK_FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'living25d', label: 'Tranh sống động' },
  { id: '27', label: 'Chủ đề 1' },
  { id: '28', label: 'Chủ đề 2' },
  { id: '29', label: 'Chủ đề 3' },
  { id: '30', label: 'Chủ đề 4' },
  { id: '31', label: 'Chủ đề 5' },
  { id: '32', label: 'Chủ đề 6' },
  { id: '33', label: 'Chủ đề 7' },
  { id: 'van', label: 'Thơ vần' },
] as const;

export function ReadingCornerPage() {
  const readingList = useMemo(
    () => READING_PASSAGES.filter((p) => p.kind !== 'riddle'),
    []
  );
  const riddles = useMemo(
    () => READING_PASSAGES.filter((p) => p.kind === 'riddle'),
    []
  );

  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedReadingId, setSelectedReadingId] = useState('td-01');
  const [selectedRiddleId, setSelectedRiddleId] = useState(riddles[0]?.id ?? 'do-em-chu-heo');
  const [selectedDrillId, setSelectedDrillId] = useState(SPELLING_DRILLS[0]?.id ?? 'drill-w27');
  const [selectedMatrixId, setSelectedMatrixId] = useState(
    SYNTHESIS_MATRICES[3]?.id ?? 'matrix-tap2-bai95'
  );

  const filteredReadings = useMemo(() => {
    const q = searchText.normalize('NFC').trim().toLowerCase();
    return readingList.filter((p) => {
      if (weekFilter === 'living25d' && !getLivingBookPage(p.id)) return false;
      if (weekFilter === 'van' && p.week !== undefined) return false;
      if (weekFilter !== 'all' && weekFilter !== 'van' && weekFilter !== 'living25d' && String(p.week) !== weekFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.author?.toLowerCase().includes(q) ?? false) ||
        p.sgkSource.toLowerCase().includes(q) ||
        (p.readingNumber !== undefined && `bài ${p.readingNumber}`.includes(q))
      );
    });
  }, [readingList, weekFilter, searchText]);

  const activeReading =
    readingList.find((p) => p.id === selectedReadingId) ?? filteredReadings[0] ?? readingList[0]!;
  const activeRiddle = riddles.find((p) => p.id === selectedRiddleId) ?? riddles[0]!;
  const activeDrill = SPELLING_DRILLS.find((d) => d.id === selectedDrillId) ?? SPELLING_DRILLS[0]!;
  const activeMatrix =
    SYNTHESIS_MATRICES.find((m) => m.id === selectedMatrixId) ?? SYNTHESIS_MATRICES[0]!;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Editorial Heritage Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="jade">Góc Đọc Thơ &amp; Giải Đố</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Thư Viện Tập Đọc, Câu Đố &amp; Chính Tả
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Đọc thơ vui, giải câu đố dân gian và chơi điền chữ chính tả. Chạm vào bất kỳ tiếng nào để nghe đánh vần chuẩn Bắc – Nam.
            </p>
          </div>

          <Button asChild variant="bamboo" size="default" className="shrink-0 rounded-2xl">
            <Link to="/hoc?track=sgk_full">
              <span>Mở đủ 125 bài học</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <Tabs defaultValue="poems" className="space-y-5">
          <TabsList className="grid w-full grid-cols-2 gap-1.5 sm:inline-flex sm:w-auto">
            <TabsTrigger value="poems" className="gap-1.5 px-3 text-xs sm:px-4 sm:text-sm">
              <BookOpenText className="h-4 w-4 shrink-0" />
              <span className="truncate">Tập đọc ({readingList.length})</span>
            </TabsTrigger>
            <TabsTrigger value="riddles" data-testid="tab-riddles" className="gap-1.5 px-3 text-xs sm:px-4 sm:text-sm">
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">Câu đố ({riddles.length})</span>
            </TabsTrigger>
            <TabsTrigger value="drills" className="gap-1.5 px-3 text-xs sm:px-4 sm:text-sm">
              <PencilLine className="h-4 w-4 shrink-0" />
              <span className="truncate">Chính tả ({SPELLING_DRILLS.length})</span>
            </TabsTrigger>
            <TabsTrigger value="matrices" className="gap-1.5 px-3 text-xs sm:px-4 sm:text-sm">
              <Grid2x2 className="h-4 w-4 shrink-0" />
              <span className="truncate">Bảng ôn ({SYNTHESIS_MATRICES.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Mobbin Headway-style 36+2 Reading Library */}
          <TabsContent value="poems" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {WEEK_FILTERS.map((wf) => (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(460);
                      setWeekFilter(wf.id);
                    }}
                    className={cn(
                      'min-h-10 rounded-xl px-2.5 py-1.5 font-display text-xs font-bold transition-colors cursor-pointer whitespace-nowrap',
                      weekFilter === wf.id
                        ? 'bg-jade text-primary-foreground shadow-craft-sm'
                        : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {wf.id === 'all'
                      ? `Tất cả (${readingList.length})`
                      : wf.id === 'living25d'
                        ? `Tranh sống động (${readingList.filter((p) => Boolean(getLivingBookPage(p.id))).length})`
                        : wf.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full shrink-0 sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Tìm tên bài đọc..."
                  aria-label="Tìm kiếm bài tập đọc"
                  className="h-11 rounded-xl bg-card pl-9 text-base font-semibold"
                />
              </div>
            </div>

            {/* Compact Headway Library Selector Strip (Scrollable inside rounded shelf, zero overflow!) */}
            <div className="rounded-2xl border border-border/75 bg-card/80 p-3 shadow-craft-sm">
              <div className="grid max-h-[240px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {filteredReadings.map((p) => {
                  const active = p.id === activeReading.id;
                  return (
                    <button
                      key={p.id}
                      data-testid={`reading-${p.id}`}
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(490);
                        setSelectedReadingId(p.id);
                      }}
                      className={cn(
                        'flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer',
                        active
                          ? 'border-jade bg-jade text-primary-foreground shadow-craft-sm'
                          : 'border-border/70 bg-background text-foreground hover:bg-muted/70'
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-extrabold">
                          {p.readingNumber ? `${p.readingNumber}. ` : ''}
                          {p.title}
                        </p>
                        <p
                          className={cn(
                            'truncate text-[11px] font-semibold',
                            active ? 'opacity-90' : 'text-muted-foreground'
                          )}
                        >
                          {p.week ? `Chủ đề ${p.week - 26}` : 'Thơ luyện vần'}
                          {p.memorize ? ' · Học thuộc lòng' : p.readMore ? ' · Đọc thêm' : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {getLivingBookPage(p.id) ? (
                          <span
                            className={cn(
                              'rounded-lg px-1.5 py-0.5 font-display text-[10px] font-extrabold',
                              active ? 'bg-amber-300 text-slate-950' : 'bg-coral-soft text-coral-ink'
                            )}
                          >
                            Nổi
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            'rounded-lg px-2 py-0.5 font-display text-[10px] font-extrabold uppercase',
                            active ? 'bg-black/20 text-white' : 'bg-muted text-muted-foreground'
                          )}
                        >
                          {p.kind === 'story' ? 'Truyện' : p.kind === 'dong_dao' ? 'Đồng dao' : 'Thơ'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <InteractiveReadingCard passage={activeReading} />
          </TabsContent>

          {/* Tab 2: ALL 8/8 Verbatim SGK Folk Riddles */}
          <TabsContent value="riddles" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {riddles.map((r) => {
                const active = r.id === activeRiddle.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(510);
                      setSelectedRiddleId(r.id);
                    }}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-1.5 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-colors cursor-pointer',
                      active
                        ? 'tile-tactile tile-honey-solid'
                        : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
                    )}
                  >
                    <span>{r.title}</span>
                    {getLivingBookPage(r.id) ? (
                      <span className="rounded-md bg-coral-soft px-1.5 py-0.5 text-[10px] font-extrabold text-coral-ink">
                        Tranh nổi
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <InteractiveReadingCard passage={activeRiddle} />
          </TabsContent>

          {/* Tab 3: 6 Weekly Tập chép – Chính tả Interactive Fill-in-the-Blank Drills */}
          <TabsContent value="drills" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {SPELLING_DRILLS.map((d) => {
                const active = d.id === activeDrill.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(500);
                      setSelectedDrillId(d.id);
                    }}
                    className={cn(
                      'min-h-11 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-colors cursor-pointer',
                      active
                        ? 'tile-tactile tile-ocean-solid'
                        : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
                    )}
                  >
                    Bộ {SPELLING_DRILLS.indexOf(d) + 1}
                  </button>
                );
              })}
            </div>

            <SpellingDrillCard drill={activeDrill} />
          </TabsContent>

          {/* Tab 4: 4 Interactive SGK Synthesis Matrices */}
          <TabsContent value="matrices" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {SYNTHESIS_MATRICES.map((m) => {
                const active = m.id === activeMatrix.id;
                const shortLabel =
                  m.id === 'matrix-tap1-bai7'
                    ? 'Bảng 1 · Ghép âm Chặng 1'
                    : m.id === 'matrix-tap1-bai22'
                      ? 'Bảng 2 · Quy tắc bạn k'
                      : m.id === 'matrix-tap1-bai79'
                        ? 'Bảng 3 · Bảng ghép vần tổng hợp'
                        : 'Bảng 4 · Vần đôi iê / yê';
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(480);
                      setSelectedMatrixId(m.id);
                    }}
                    className={cn(
                      'min-h-11 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-colors cursor-pointer',
                      active
                        ? 'tile-tactile tile-ocean-solid'
                        : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
                    )}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            <SynthesisMatrixBoard matrix={activeMatrix} />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
