import { AppShell } from '@/components/layout/AppShell';
import { InteractiveReadingCard } from '@/components/phonics/InteractiveReadingCard';
import { SpellingDrillCard } from '@/components/phonics/SpellingDrillCard';
import { SynthesisMatrixBoard } from '@/components/phonics/SynthesisMatrixBoard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  { id: 'all', label: 'Tất cả (38)' },
  { id: '27', label: 'Tuần 27' },
  { id: '28', label: 'Tuần 28' },
  { id: '29', label: 'Tuần 29' },
  { id: '30', label: 'Tuần 30' },
  { id: '31', label: 'Tuần 31' },
  { id: '32', label: 'Tuần 32' },
  { id: '33', label: 'Tuần 33' },
  { id: 'van', label: 'Phần Vần' },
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
      if (weekFilter === 'van' && p.week !== undefined) return false;
      if (weekFilter !== 'all' && weekFilter !== 'van' && String(p.week) !== weekFilter) return false;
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
            <Badge variant="jade">Trọn bộ SGK Tiếng Việt 1 · 1990 & 1996</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Thư Viện 36 Bài Tập Đọc, 8 Câu Đố & Chính Tả
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Đầy đủ 36/36 bài Tập đọc Tuần 27–33, 8/8 câu đố dân gian, 6 bộ Chính tả điền chữ và 4 bảng tổng ôn vần. Chạm từng tiếng để nghe đánh vần chuẩn Bắc – Nam.
            </p>
          </div>

          <Button asChild variant="bamboo" size="default" className="shrink-0">
            <Link to="/hoc?track=sgk_full">
              <span>Mở đủ 125 bài SGK</span>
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
            <TabsTrigger value="riddles" className="gap-1.5 px-3 text-xs sm:px-4 sm:text-sm">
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
                    {wf.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full shrink-0 sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Tìm tên bài, tác giả..."
                  aria-label="Tìm kiếm bài tập đọc"
                  className="h-11 rounded-xl bg-card pl-9 text-sm font-semibold"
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
                          {p.week ? `Tuần ${p.week}` : `Tập ${p.volume} · Vần`}
                          {p.memorize ? ' · Học thuộc lòng' : p.readMore ? ' · Đọc thêm' : ''}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-lg px-2 py-0.5 font-display text-[10px] font-extrabold uppercase',
                          active ? 'bg-black/20 text-white' : 'bg-muted text-muted-foreground'
                        )}
                      >
                        {p.kind === 'story' ? 'Truyện' : p.kind === 'dong_dao' ? 'Đồng dao' : 'Thơ'}
                      </span>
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
                      'min-h-11 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-colors cursor-pointer',
                      active
                        ? 'tile-tactile tile-honey-solid'
                        : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
                    )}
                  >
                    {r.title}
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
                    Tuần {d.week}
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
                    ? 'Tập 1 · Bài 7 (Chặng 1)'
                    : m.id === 'matrix-tap1-bai22'
                      ? 'Tập 1 · Bài 22 (Quy tắc k)'
                      : m.id === 'matrix-tap1-bai79'
                        ? 'Tập 1 · Bài 79 (Bảng 11×7 vần)'
                        : 'Tập 2 · Bài 95–98 (iê / yê #p=19)';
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
