import { AppShell } from '@/components/layout/AppShell';
import { InteractiveReadingCard } from '@/components/phonics/InteractiveReadingCard';
import { SynthesisMatrixBoard } from '@/components/phonics/SynthesisMatrixBoard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import { READING_PASSAGES, SYNTHESIS_MATRICES } from '@vanvui/phonics-engine';
import { ArrowRight, BookOpenText, Grid2x2, HelpCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

export function ReadingCornerPage() {
  const poems = useMemo(
    () => READING_PASSAGES.filter((p) => p.kind === 'poem' || p.kind === 'dong_dao'),
    []
  );
  const riddles = useMemo(
    () => READING_PASSAGES.filter((p) => p.kind === 'riddle'),
    []
  );

  const [selectedPoemId, setSelectedPoemId] = useState(poems[0]?.id ?? 'em-yeu-co-giao');
  const [selectedRiddleId, setSelectedRiddleId] = useState(riddles[0]?.id ?? 'do-em-chu-heo');
  const [selectedMatrixId, setSelectedMatrixId] = useState(
    SYNTHESIS_MATRICES[3]?.id ?? 'matrix-tap2-bai95'
  );

  const activePoem = poems.find((p) => p.id === selectedPoemId) ?? poems[0]!;
  const activeRiddle = riddles.find((p) => p.id === selectedRiddleId) ?? riddles[0]!;
  const activeMatrix =
    SYNTHESIS_MATRICES.find((m) => m.id === selectedMatrixId) ?? SYNTHESIS_MATRICES[0]!;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Editorial Heritage Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="jade">Di sản SGK Tiếng Việt 1 · 1990 & 1996</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
              Góc Tập Đọc, Câu Đố & Bảng Ôn Vần
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Chạm vào bất kỳ tiếng nào trong bài thơ để nghe đánh vần chuẩn, giải câu đố dân gian và khám phá bảng tổng ôn vần Tập 1–Tập 2.
            </p>
          </div>

          <Button asChild variant="bamboo" size="default" className="shrink-0">
            <Link to="/bai-hoc/stage-5-4">
              <span>Học bài iêu / yêu (#p=19)</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <Tabs defaultValue="poems" className="space-y-5">
          <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
            <TabsTrigger value="poems" className="gap-1 px-2 text-xs sm:gap-1.5 sm:px-4 sm:text-sm">
              <BookOpenText className="h-4 w-4 shrink-0" />
              <span className="truncate">Thơ ({poems.length})</span>
            </TabsTrigger>
            <TabsTrigger value="riddles" className="gap-1 px-2 text-xs sm:gap-1.5 sm:px-4 sm:text-sm">
              <HelpCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">Câu đố ({riddles.length})</span>
            </TabsTrigger>
            <TabsTrigger value="matrices" className="gap-1 px-2 text-xs sm:gap-1.5 sm:px-4 sm:text-sm">
              <Grid2x2 className="h-4 w-4 shrink-0" />
              <span className="truncate">Bảng ôn ({SYNTHESIS_MATRICES.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Poems & Đồng dao */}
          <TabsContent value="poems" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {poems.map((p) => {
                const active = p.id === activePoem.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(470);
                      setSelectedPoemId(p.id);
                    }}
                    className={cn(
                      'min-h-11 rounded-2xl px-4 py-2 font-display text-sm font-bold transition-colors cursor-pointer',
                      active
                        ? 'tile-tactile tile-jade-solid'
                        : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
                    )}
                  >
                    <span>{p.title}</span>
                    <span className="ml-1.5 text-xs opacity-80">· T{p.volume}</span>
                  </button>
                );
              })}
            </div>

            <InteractiveReadingCard passage={activePoem} />
          </TabsContent>

          {/* Tab 2: Folk Riddles */}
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

          {/* Tab 3: Interactive SGK Synthesis Matrices (Bài 7, Bài 22, Bài 79, Bài 95) */}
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
