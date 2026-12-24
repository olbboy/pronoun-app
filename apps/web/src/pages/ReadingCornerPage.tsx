import { AppShell } from '@/components/layout/AppShell';
import { InteractiveReadingCard } from '@/components/phonics/InteractiveReadingCard';
import { MoralLessonCard } from '@/components/phonics/MoralLessonCard';
import { SpellingDrillCard } from '@/components/phonics/SpellingDrillCard';
import { StoryTaleCard } from '@/components/phonics/StoryTaleCard';
import { SynthesisMatrixBoard } from '@/components/phonics/SynthesisMatrixBoard';
import { PoemOfTheDayCard } from '@/components/poems/PoemOfTheDayCard';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getLivingBookPage } from '@/data/livingBookPages';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  MORAL_LESSONS,
  READING_PASSAGES,
  SPELLING_DRILLS,
  STORY_TALES,
  SYNTHESIS_MATRICES,
  type MoralTheme,
  type StoryTheme,
} from '@vanvui/phonics-engine';
import {
  BookHeart,
  BookOpenText,
  Grid2x2,
  HeartHandshake,
  HelpCircle,
  PencilLine,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

type LibraryTab = 'poems' | 'ethics' | 'stories' | 'riddles' | 'drills' | 'matrices';

const VALID_TABS = new Set<LibraryTab>([
  'poems',
  'ethics',
  'stories',
  'riddles',
  'drills',
  'matrices',
]);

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

const MORAL_THEME_FILTERS: ReadonlyArray<{ id: 'all' | MoralTheme; label: string }> = [
  { id: 'all', label: 'Tất cả (15)' },
  { id: 'nep_song', label: 'Nếp sống' },
  { id: 'truong_lop', label: 'Trường lớp' },
  { id: 'gia_dinh', label: 'Gia đình' },
  { id: 'an_toan_thien_nhien', label: 'An toàn & Cây xanh' },
];

const STORY_THEME_FILTERS: ReadonlyArray<{ id: 'all' | StoryTheme; label: string }> = [
  { id: 'all', label: 'Tất cả (34)' },
  { id: 'gia_dinh', label: 'Gia đình & Yêu thương' },
  { id: 'loai_vat', label: 'Thế giới Loài vật' },
  { id: 'tri_khon', label: 'Trí khôn & Chăm chỉ' },
  { id: 'truyen_thuyet', label: 'Truyền thuyết & Anh hùng' },
];

export function ReadingCornerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab') as LibraryTab | null;
  const [activeTab, setActiveTab] = useState<LibraryTab>(
    initialTabParam && VALID_TABS.has(initialTabParam) ? initialTabParam : 'poems'
  );

  useEffect(() => {
    const t = searchParams.get('tab') as LibraryTab | null;
    if (t && VALID_TABS.has(t) && t !== activeTab) {
      setActiveTab(t);
    }
  }, [searchParams, activeTab]);

  function handleTabChange(next: string) {
    const val = next as LibraryTab;
    audioEngine.playWoodTap(490);
    setActiveTab(val);
    if (val === 'poems') {
      if (searchParams.has('tab')) {
        searchParams.delete('tab');
        setSearchParams(searchParams, { replace: true });
      }
    } else {
      searchParams.set('tab', val);
      setSearchParams(searchParams, { replace: true });
    }
  }

  const readingList = useMemo(
    () => READING_PASSAGES.filter((p) => p.kind !== 'riddle'),
    []
  );
  const riddles = useMemo(
    () => READING_PASSAGES.filter((p) => p.kind === 'riddle'),
    []
  );

  // Tập đọc state
  const [weekFilter, setWeekFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedReadingId, setSelectedReadingId] = useState('td-01');

  // Bé ngoan (Đạo đức) state
  const [moralTheme, setMoralTheme] = useState<'all' | MoralTheme>('all');
  const [selectedMoralId, setSelectedMoralId] = useState(MORAL_LESSONS[0]?.id ?? 'dd-01');

  // Truyện kể state
  const [storyTheme, setStoryTheme] = useState<'all' | StoryTheme>('all');
  const [storySearch, setStorySearch] = useState('');
  const [showStoryFilters, setShowStoryFilters] = useState(false);
  const [selectedStoryId, setSelectedStoryId] = useState(STORY_TALES[0]?.id ?? 'tr-01');

  // Other tabs state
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

  const filteredMorals = useMemo(
    () =>
      moralTheme === 'all'
        ? MORAL_LESSONS
        : MORAL_LESSONS.filter((m) => m.theme === moralTheme),
    [moralTheme]
  );

  const filteredStories = useMemo(() => {
    const q = storySearch.normalize('NFC').trim().toLowerCase();
    return STORY_TALES.filter((s) => {
      if (storyTheme !== 'all' && s.theme !== storyTheme) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        `truyện ${s.storyNumber}`.includes(q)
      );
    });
  }, [storyTheme, storySearch]);

  const activeReading =
    readingList.find((p) => p.id === selectedReadingId) ?? filteredReadings[0] ?? readingList[0]!;
  const activeMoral =
    MORAL_LESSONS.find((m) => m.id === selectedMoralId) ?? filteredMorals[0] ?? MORAL_LESSONS[0]!;
  const activeStory =
    STORY_TALES.find((s) => s.id === selectedStoryId) ?? filteredStories[0] ?? STORY_TALES[0]!;
  const activeRiddle = riddles.find((p) => p.id === selectedRiddleId) ?? riddles[0]!;
  const activeDrill = SPELLING_DRILLS.find((d) => d.id === selectedDrillId) ?? SPELLING_DRILLS[0]!;
  const activeMatrix =
    SYNTHESIS_MATRICES.find((m) => m.id === selectedMatrixId) ?? SYNTHESIS_MATRICES[0]!;

  return (
    <AppShell>
      <div className="space-y-4 sm:space-y-5">
        {/* Compact Picture-Book Library Header */}
        <div>
          <Badge variant="jade">Góc Tập Đọc &amp; Kể Chuyện</Badge>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl short:mt-1 short:text-xl">
            Thư Viện Sách Tranh, Bé Ngoan &amp; Truyện Kể
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground short:hidden">
            Đọc thơ vui, học 15 bài bé ngoan, nghe 34 truyện cổ tích và chạm bất kỳ chữ nào để đánh vần.
          </p>
        </div>

        <PoemOfTheDayCard className="sm:w-fit sm:pr-6" />

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <div className="no-scrollbar max-sm:scroll-fade-x -mx-4 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0">
            <TabsList className="inline-flex w-max min-w-full justify-start gap-1.5 lg:w-auto lg:min-w-0">
              <TabsTrigger value="poems" className="shrink-0 gap-1.5 px-3.5 text-xs sm:text-sm">
                <BookOpenText className="h-4 w-4 shrink-0" />
                <span>Tập đọc ({readingList.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="ethics"
                data-testid="tab-ethics"
                className="shrink-0 gap-1.5 px-3.5 text-xs sm:text-sm"
              >
                <HeartHandshake className="h-4 w-4 shrink-0" />
                <span>Bé ngoan ({MORAL_LESSONS.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="stories"
                data-testid="tab-stories"
                className="shrink-0 gap-1.5 px-3.5 text-xs sm:text-sm"
              >
                <BookHeart className="h-4 w-4 shrink-0" />
                <span>Truyện kể ({STORY_TALES.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="riddles"
                data-testid="tab-riddles"
                className="shrink-0 gap-1.5 px-3.5 text-xs sm:text-sm"
              >
                <HelpCircle className="h-4 w-4 shrink-0" />
                <span>Câu đố ({riddles.length})</span>
              </TabsTrigger>
              <TabsTrigger value="drills" className="shrink-0 gap-1.5 px-3.5 text-xs sm:text-sm">
                <PencilLine className="h-4 w-4 shrink-0" />
                <span>Chính tả ({SPELLING_DRILLS.length})</span>
              </TabsTrigger>
              <TabsTrigger value="matrices" className="shrink-0 gap-1.5 px-3.5 text-xs sm:text-sm">
                <Grid2x2 className="h-4 w-4 shrink-0" />
                <span>Bảng ôn ({SYNTHESIS_MATRICES.length})</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: Picture-Book-First Reading Library (38) */}
          <TabsContent value="poems" className="mt-0 space-y-4">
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
                    'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1 font-display text-xs font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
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
                        'group flex w-[148px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border p-1.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-150 ease-[var(--ease-ui)] hover:-translate-y-0.5 enabled:active:scale-[0.96] cursor-pointer sm:w-[164px]',
                        active
                          ? 'border-jade bg-jade text-primary-foreground shadow-craft-md ring-2 ring-jade/30'
                          : 'border-border/80 bg-card text-foreground shadow-craft-sm hover:border-jade/50'
                      )}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-muted outline outline-1 -outline-offset-1 outline-black/10">
                        <img
                          src={coverSrc}
                          alt={p.title}
                          loading="eager"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="mt-1.5 line-clamp-2 min-h-[2.15rem] px-1 font-display text-xs font-extrabold leading-snug">
                        {p.readingNumber ? `${p.readingNumber}. ` : ''}
                        {p.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <InteractiveReadingCard passage={activeReading} />
          </TabsContent>

          {/* Tab 2: NEW! Bé Ngoan — 15 Illustrated Moral Story Lessons */}
          <TabsContent value="ethics" className="mt-0 space-y-4">
            <div className="space-y-2.5">
              <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                {MORAL_THEME_FILTERS.map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(470);
                      setMoralTheme(tf.id);
                    }}
                    className={cn(
                      'min-h-10 shrink-0 whitespace-nowrap rounded-full px-3.5 py-1 font-display text-xs font-bold transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                      moralTheme === tf.id
                        ? 'bg-coral text-primary-foreground shadow-craft-sm'
                        : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>

              <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {filteredMorals.map((m) => {
                  const active = m.id === activeMoral.id;
                  return (
                    <button
                      key={m.id}
                      data-testid={`ethics-${m.id}`}
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(500);
                        setSelectedMoralId(m.id);
                      }}
                      className={cn(
                        'flex w-[148px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border p-1.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-150 ease-[var(--ease-ui)] hover:-translate-y-0.5 enabled:active:scale-[0.96] cursor-pointer sm:w-[164px]',
                        active
                          ? 'border-coral bg-coral text-primary-foreground shadow-craft-md ring-2 ring-coral/30'
                          : 'border-border/80 bg-card text-foreground shadow-craft-sm hover:border-coral/50'
                      )}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-muted outline outline-1 -outline-offset-1 outline-black/10">
                        <img
                          src={`/illustrations/${m.illustrationKey}.webp`}
                          alt={m.title}
                          loading="eager"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-1.5 top-1.5 rounded-md bg-card/92 px-1.5 py-0.5 font-display text-[10px] font-extrabold text-foreground shadow-craft-sm">
                          Bài {m.lessonNumber}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 min-h-[2.15rem] px-1 font-display text-xs font-extrabold leading-snug">
                        {m.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <MoralLessonCard lesson={activeMoral} />
          </TabsContent>

          {/* Tab 3: NEW! Truyện Kể — 34 Classic Vietnamese Children's Stories */}
          <TabsContent value="stories" className="mt-0 space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  Chọn truyện kể ({filteredStories.length} truyện)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playWoodTap(470);
                    setShowStoryFilters((v) => !v);
                  }}
                  aria-expanded={showStoryFilters}
                  className={cn(
                    'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1 font-display text-xs font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                    showStoryFilters || storyTheme !== 'all' || storySearch
                      ? 'border-plum/40 bg-plum-soft text-plum-ink'
                      : 'border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Lọc &amp; Tìm truyện</span>
                </button>
              </div>

              {showStoryFilters && (
                <div className="space-y-2.5 rounded-2xl border border-border/75 bg-card/90 p-3 shadow-craft-sm">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={storySearch}
                      onChange={(e) => setStorySearch(e.target.value)}
                      placeholder="Tìm tên truyện (vd: Dê con, Hoa cúc)..."
                      aria-label="Tìm kiếm truyện kể"
                      className="h-11 rounded-xl bg-background pl-9 text-base font-semibold"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STORY_THEME_FILTERS.map((sf) => (
                      <button
                        key={sf.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playWoodTap(460);
                          setStoryTheme(sf.id);
                        }}
                        className={cn(
                          'min-h-9 rounded-full px-3 py-1 font-display text-xs font-bold transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer whitespace-nowrap',
                          storyTheme === sf.id
                            ? 'bg-plum text-primary-foreground shadow-craft-sm'
                            : 'border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}
                      >
                        {sf.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                {filteredStories.map((s) => {
                  const active = s.id === activeStory.id;
                  return (
                    <button
                      key={s.id}
                      data-testid={`story-${s.id}`}
                      type="button"
                      onClick={() => {
                        audioEngine.playWoodTap(500);
                        setSelectedStoryId(s.id);
                      }}
                      className={cn(
                        'flex w-[148px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border p-1.5 text-left transition-[transform,border-color,background-color,box-shadow] duration-150 ease-[var(--ease-ui)] hover:-translate-y-0.5 enabled:active:scale-[0.96] cursor-pointer sm:w-[164px]',
                        active
                          ? 'border-plum bg-plum text-primary-foreground shadow-craft-md ring-2 ring-plum/30'
                          : 'border-border/80 bg-card text-foreground shadow-craft-sm hover:border-plum/50'
                      )}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-muted outline outline-1 -outline-offset-1 outline-black/10">
                        <img
                          src={`/illustrations/${s.illustrationKey}.webp`}
                          alt={s.title}
                          loading="eager"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-1.5 top-1.5 rounded-md bg-card/92 px-1.5 py-0.5 font-display text-[10px] font-extrabold text-foreground shadow-craft-sm">
                          #{s.storyNumber}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 min-h-[2.15rem] px-1 font-display text-xs font-extrabold leading-snug">
                        {s.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <StoryTaleCard story={activeStory} />
          </TabsContent>

          {/* Tab 4: Folk Riddles */}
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

          {/* Tab 5: Interactive Spelling Drills */}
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

          {/* Tab 6: Interactive Synthesis Matrices */}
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
