import { AppShell } from '@/components/layout/AppShell';
import { InteractiveReadingCard } from '@/components/phonics/InteractiveReadingCard';
import { SpellingDrillCard } from '@/components/phonics/SpellingDrillCard';
import { SynthesisMatrixBoard } from '@/components/phonics/SynthesisMatrixBoard';
import { Badge } from '@/components/ui/badge';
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
import { BookOpenText, Grid2x2, HelpCircle, PencilLine, Search, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';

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
  const [showFilters, setShowFilters] = useState(false);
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
      if (
        weekFilter !== 'all' &&
        weekFilter !== 'van' &&
        weekFilter !== 'living25d' &&
        String(p.week) !== weekFilter
      )
        return false;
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
      <div className="space-y-4 sm:space-y-5">
        {/* Compact Picture-Book Header (Keeps the Living Storybook Above the Fold!) */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <Badge variant="jade">Góc Tập Đọc &amp; Giải Đố</Badge>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              Sách Tranh Thơ Vui &amp; Câu Đố
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Chạm bất kỳ tiếng nào trong bài thơ để nghe đánh vần chuẩn Bắc – Nam.
            </p>
          </div>
        </div>

        <Tabs defaultValue="poems" className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <TabsList className="grid w-full grid-cols-2 gap-1.5 sm:inline-flex sm:w-auto">
              <TabsTrigger value="poems" className="gap-1.5 px-3 text-xs sm:px-4 sm:text-sm">
                <BookOpenText className="h-4 w-4 shrink-0" />
                <span className="truncate">Tập đọc ({readingList.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="riddles"
                data-testid="tab-riddles"
                className="gap-1.5 px-3 text-xs sm:px-4 sm:text-sm"
              >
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
          </div>

          {/* Tab 1: Picture-Book-First Reading Library */}
          <TabsContent value="poems" className="mt-0 space-y-4">
            {/* Compact Illustrated Book-Cover Carousel + Optional Parent Filter Toggle */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  Chọn trang sách ({filteredReadings.length} bài)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playWoodTap(470);
                    setShowFilters((v) => !v);
                  }}
                  aria-expanded={showFilters}
                  className={cn(
                    'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 font-display text-xs font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                    showFilters || weekFilter !== 'all' || searchText
                      ? 'border-jade/40 bg-jade-soft text-jade-ink'
                      : 'border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Lọc &amp; Tìm bài</span>
                </button>
              </div>

              {showFilters && (
                <div className="space-y-2.5 rounded-2xl border border-border/75 bg-card/90 p-3 shadow-craft-sm">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="Tìm tên bài thơ, câu chuyện..."
                      aria-label="Tìm kiếm bài tập đọc"
                      className="h-11 rounded-xl bg-background pl-9 text-base font-semibold"
                    />
                  </div>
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
                          'min-h-9 rounded-full px-3 py-1 font-display text-xs font-bold transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer whitespace-nowrap',
                          weekFilter === wf.id
                            ? 'bg-jade text-primary-foreground shadow-craft-sm'
                            : 'border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}
                      >
                        {wf.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Horizontal Picture-Book Cover Shelf (Shows real artwork thumbnails; keeps all data-testid buttons directly clickable!) */}
              <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {filteredReadings.map((p) => {
                  const active = p.id === activeReading.id;
                  const living = getLivingBookPage(p.id);
                  const coverSrc =
                    living?.sceneSrc ??
                    (p.illustrationKey
                      ? `/illustrations/${p.illustrationKey}.webp`
                      : '/illustrations/hero-village.webp');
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
                        'group flex w-[132px] shrink-0 snap-start flex-col overflow-hidden rounded-[18px] border p-1.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:w-[144px]',
                        active
                          ? 'border-jade bg-jade text-primary-foreground shadow-craft-md ring-2 ring-jade/30'
                          : 'border-border/80 bg-card text-foreground shadow-craft-sm hover:border-jade/50'
                      )}
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] bg-muted outline outline-1 -outline-offset-1 outline-black/10">
                        <img
                          src={coverSrc}
                          alt={p.title}
                          loading="eager"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="mt-1.5 truncate px-1 font-display text-xs font-extrabold leading-tight">
                        {p.readingNumber ? `${p.readingNumber}. ` : ''}
                        {p.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hero Living Picture-Book Card (Immediately Above the Fold!) */}
            <InteractiveReadingCard passage={activeReading} />
          </TabsContent>

          {/* Tab 2: Folk Riddles */}
          <TabsContent value="riddles" className="mt-0 space-y-4">
            <div className="no-scrollbar -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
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
                      'inline-flex min-h-11 shrink-0 snap-start items-center gap-1.5 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-[background-color,color,transform,box-shadow] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                      active
                        ? 'tile-tactile tile-honey-solid'
                        : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
                    )}
                  >
                    <span>{r.title}</span>
                  </button>
                );
              })}
            </div>

            <InteractiveReadingCard passage={activeRiddle} />
          </TabsContent>

          {/* Tab 3: Interactive Spelling Drills */}
          <TabsContent value="drills" className="mt-0 space-y-4">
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
                      'min-h-11 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-[background-color,color,transform,box-shadow] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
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

          {/* Tab 4: Interactive Synthesis Matrices */}
          <TabsContent value="matrices" className="mt-0 space-y-4">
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
                      'min-h-11 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-[background-color,color,transform,box-shadow] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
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
