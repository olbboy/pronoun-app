import { LetterTracingCanvas } from '@/components/games/LetterTracingCanvas';
import { AppShell } from '@/components/layout/AppShell';
import { IllustrationFrame } from '@/components/phonics/IllustrationCard';
import { PhonemeTile } from '@/components/phonics/PhonemeTile';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import {
  DIGRAPH_CATALOG,
  getRimeAudioKey,
  LETTER_CATALOG,
  RIME_CATALOG,
  type DigraphEntry,
  type LetterEntry,
} from '@vanvui/phonics-engine';
import { Box, Music, Volume2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { RemountOnContextRestore } from '@/components/three/RemountOnContextRestore';

const Phonics3DStage = lazy(() =>
  import('@/components/three/Phonics3DStage').then((m) => ({ default: m.Phonics3DStage }))
);

export function LetterGardenPage() {
  const { state } = useAppStore();
  const [selectedLetter, setSelectedLetter] = useState<LetterEntry | null>(null);
  const [selectedDigraph, setSelectedDigraph] = useState<DigraphEntry | null>(null);
  const [rimeVolume, setRimeVolume] = useState<'all' | 1 | 2 | 'rare'>('all');
  const [activeRimeNote, setActiveRimeNote] = useState<string | null>(null);
  const [showcaseBlock, setShowcaseBlock] = useState<{
    text: string;
    backText: string;
    subText: string;
    palette: 'coral' | 'ocean' | 'jade';
    audioKey: string;
    speechText: string;
  }>({
    text: 'a',
    backText: 'A',
    subText: 'nguyên âm · a',
    palette: 'coral',
    audioKey: 'letters/a',
    speechText: 'a',
  });

  const filteredRimes =
    rimeVolume === 'all'
      ? RIME_CATALOG
      : rimeVolume === 'rare'
        ? RIME_CATALOG.filter((r) => r.isRare)
        : RIME_CATALOG.filter((r) => r.volume === rimeVolume);

  function getMasteryRatio(key: string): number {
    const rec = state.mastery[key];
    return rec ? rec.box / 5 : 0;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="ocean">Vườn Chữ &amp; Vần Tiếng Việt</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-foreground sm:text-4xl short:mt-1 short:text-xl">
              Vườn 29 chữ cái, 11 âm ghép &amp; vần
            </h1>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base short:hidden">
              Chạm từng thẻ để nghe đọc chuẩn, tập tô nét chữ và xem chữ in hoa trên khối gỗ xoay.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="default" className="rounded-2xl">
              <Link to="/thanh-dieu">
                <Music className="h-4 w-4 text-coral" />
                <span>Đồi 6 Dấu Thanh</span>
              </Link>
            </Button>
            <Button asChild variant="default" size="default" className="rounded-2xl">
              <Link to="/hoc">Về Ngôi Làng</Link>
            </Button>
          </div>
        </div>

        {/* Interactive 3D Carved Wood Block Inspector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold text-muted-foreground">
              <Box className="h-4 w-4 text-coral" />
              <span>Khối chữ đang xem: “{showcaseBlock.text}” · Bấm Xoay khối để xem mặt chữ hoa “{showcaseBlock.backText}”</span>
            </span>
          </div>
          <RemountOnContextRestore>
            <Suspense
              fallback={
                <div className="flex h-[240px] items-center justify-center rounded-3xl border border-border/80 bg-[#f6efe2] font-display text-sm font-bold text-muted-foreground">
                  Đang mở khối chữ gỗ...
                </div>
              }
            >
              <Phonics3DStage
                rime={showcaseBlock.text}
                tone="ngang"
                resultWord={showcaseBlock.text}
                singleBlock={{
                  text: showcaseBlock.text,
                  backText: showcaseBlock.backText,
                  subText: showcaseBlock.subText,
                  palette: showcaseBlock.palette,
                }}
                meaningHint={`Chạm khối gỗ “${showcaseBlock.text}” hoặc bấm Xoay khối để xem mặt chữ hoa “${showcaseBlock.backText}”!`}
                heightClassName="h-[240px] sm:h-[280px]"
                onBlockTap={() => {
                  audioEngine.playWoodTap(520);
                  void audioEngine.playClipOrSpeak(showcaseBlock.audioKey, showcaseBlock.speechText);
                }}
              />
            </Suspense>
          </RemountOnContextRestore>
        </div>

        <Tabs defaultValue="letters">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="letters">29 Chữ cái</TabsTrigger>
            <TabsTrigger value="digraphs">11 Phụ âm ghép</TabsTrigger>
            <TabsTrigger value="rimes">{RIME_CATALOG.length} Vần</TabsTrigger>
            <TabsTrigger value="family">Từ gia đình ({state.customWords.length})</TabsTrigger>
          </TabsList>

          {/* 29 Letters */}
          <TabsContent value="letters">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6">
              {LETTER_CATALOG.map((item) => (
                <PhonemeTile
                  key={item.id}
                  label={`${item.letter} ${item.uppercase}`}
                  sublabel={item.phoneme}
                  roleType={item.role}
                  size="lg"
                  masteryRatio={getMasteryRatio(item.letter)}
                  onClick={() => {
                    void audioEngine.playClipOrSpeak(`letters/${item.id}`, item.isolatedSpeech);
                    setShowcaseBlock({
                      text: item.letter,
                      backText: item.uppercase,
                      subText: item.phoneme,
                      palette: item.role === 'vowel' ? 'coral' : 'ocean',
                      audioKey: `letters/${item.id}`,
                      speechText: item.isolatedSpeech,
                    });
                    setSelectedLetter(item);
                  }}
                />
              ))}
            </div>
          </TabsContent>

          {/* 11 Digraphs */}
          <TabsContent value="digraphs">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {DIGRAPH_CATALOG.map((item) => (
                <PhonemeTile
                  key={item.id}
                  label={item.digraph}
                  sublabel={`${item.phoneme} · ${item.exampleWord}`}
                  roleType="digraph"
                  size="lg"
                  masteryRatio={getMasteryRatio(item.digraph)}
                  onClick={() => {
                    void audioEngine.playClipOrSpeak(`digraphs/${item.id}`, item.isolatedSpeech);
                    setShowcaseBlock({
                      text: item.digraph,
                      backText: item.digraph.toUpperCase(),
                      subText: item.phoneme,
                      palette: 'ocean',
                      audioKey: `digraphs/${item.id}`,
                      speechText: item.isolatedSpeech,
                    });
                    setSelectedDigraph(item);
                  }}
                />
              ))}
            </div>
          </TabsContent>

          {/* 153 Rimes (Tập 1 + Tập 2 + 18 Vần ít dùng Bài 121–122) */}
          <TabsContent value="rimes" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `Tất cả (${RIME_CATALOG.length} vần)` },
                  { id: 1, label: `Cơ bản (${RIME_CATALOG.filter((r) => r.volume === 1).length})` },
                  { id: 2, label: `Nâng cao (${RIME_CATALOG.filter((r) => r.volume === 2).length})` },
                  { id: 'rare', label: `Vần mở rộng (${RIME_CATALOG.filter((r) => r.isRare).length})` },
                ] as const
              ).map((opt) => (
                <button
                  key={String(opt.id)}
                  type="button"
                  onClick={() => setRimeVolume(opt.id)}
                  className={`min-h-11 rounded-2xl px-4 py-2 font-display text-xs font-bold transition-colors cursor-pointer sm:text-sm ${
                    rimeVolume === opt.id
                      ? 'tile-tactile tile-coral-solid'
                      : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {activeRimeNote ? (
              <div
                role="status"
                className="rounded-2xl border border-jade/35 bg-jade-soft/55 px-4 py-3 font-display text-sm font-bold text-jade-ink"
              >
                {activeRimeNote}
              </div>
            ) : null}

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6">
              {filteredRimes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playSparklePop();
                    setActiveRimeNote(
                      r.sampleSentence
                        ? `Vần "${r.rime}" (${r.displayText}) — Câu ví dụ: ${r.sampleSentence}`
                        : `Vần "${r.rime}" (${r.displayText}) — Từ mẫu: ${r.exampleWord}`
                    );
                    void audioEngine.playClipOrSpeak(getRimeAudioKey(r.rime), r.ttsText);
                  }}
                  className="tile-tactile tile-coral flex min-h-[76px] flex-col items-center justify-center rounded-2xl p-2.5 text-center cursor-pointer"
                >
                  <span className="font-display text-2xl font-extrabold leading-tight">{r.rime}</span>
                  <span className="mt-1 text-[11px] font-semibold opacity-80">
                    {r.exampleWord} · {r.isRare ? 'Ít dùng' : `T${r.volume}`}
                  </span>
                </button>
              ))}
            </div>
          </TabsContent>

          {/* Custom Family Words */}
          <TabsContent value="family">
            {state.customWords.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="font-display text-xl font-bold text-foreground">
                  Chưa có từ gia đình riêng nào
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Ba mẹ có thể vào <strong>Góc Ba Mẹ</strong> để thêm tên bé, tên ông bà hoặc món bé thích — hệ thống sẽ tự động phân tách đánh vần chuẩn Tiếng Việt.
                </p>
              </Card>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3">
                {state.customWords.map((cw) => (
                  <Card key={cw.id} className="flex flex-col justify-between p-5">
                    <div>
                      <Badge variant="bamboo">{cw.category}</Badge>
                      <p className="mt-2 font-display text-3xl font-extrabold text-coral">{cw.word}</p>
                      <p className="mt-1 font-display text-sm font-bold text-ocean-ink">
                        {cw.displaySpelling}
                      </p>
                      {cw.hintSentence ? (
                        <p className="mt-1.5 text-xs text-muted-foreground">{cw.hintSentence}</p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="honey"
                      size="sm"
                      className="mt-4"
                      onClick={() => void audioEngine.speakVietnamese(cw.ttsSpelling)}
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>Nghe đánh vần</span>
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Single Letter Detail + Interactive Tracing Modal */}
      <Dialog open={Boolean(selectedLetter)} onOpenChange={(o) => !o && setSelectedLetter(null)}>
        <DialogContent className="sm:max-w-lg">
          {selectedLetter ? (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant={selectedLetter.role === 'vowel' ? 'default' : 'ocean'}>
                    {selectedLetter.role === 'vowel' ? 'Nguyên âm' : 'Phụ âm'}
                  </Badge>
                  <Badge variant="outline">Đọc âm: {selectedLetter.phoneme}</Badge>
                </div>
                <DialogTitle className="mt-1 text-3xl">
                  Chữ {selectedLetter.letter} · {selectedLetter.uppercase}
                </DialogTitle>
                <DialogDescription>
                  Từ mẫu: <strong className="text-foreground">{selectedLetter.exampleWord}</strong> — {selectedLetter.exampleGloss}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 flex flex-col items-center gap-4">
                {selectedLetter.illustrationKey ? (
                  <IllustrationFrame
                    illustrationKey={selectedLetter.illustrationKey}
                    alt={selectedLetter.exampleGloss}
                    className="h-24 w-24 rounded-2xl"
                  />
                ) : null}
                <LetterTracingCanvas letter={selectedLetter} />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Digraph Detail Modal */}
      <Dialog open={Boolean(selectedDigraph)} onOpenChange={(o) => !o && setSelectedDigraph(null)}>
        <DialogContent>
          {selectedDigraph ? (
            <>
              <DialogHeader>
                <Badge variant="ocean">Phụ âm ghép · Đọc: {selectedDigraph.phoneme}</Badge>
                <DialogTitle className="mt-1 text-4xl">
                  {selectedDigraph.digraph} · {selectedDigraph.uppercase}
                </DialogTitle>
                <DialogDescription>
                  Từ mẫu: <strong className="text-foreground">{selectedDigraph.exampleWord}</strong> — {selectedDigraph.exampleGloss}
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4 space-y-4">
                {selectedDigraph.illustrationKey ? (
                  <IllustrationFrame
                    illustrationKey={selectedDigraph.illustrationKey}
                    alt={selectedDigraph.exampleGloss}
                    className="mx-auto h-36 w-36 rounded-3xl"
                  />
                ) : null}
                {selectedDigraph.orthographyNote ? (
                  <div className="rounded-2xl bg-honey-soft p-3.5 text-sm font-semibold text-honey-ink">
                    Quy tắc chính tả: {selectedDigraph.orthographyNote}
                  </div>
                ) : null}
                <Button
                  type="button"
                  variant="ocean"
                  size="lg"
                  className="w-full"
                  onClick={() =>
                    void audioEngine.playClipOrSpeak(
                      `digraphs/${selectedDigraph.id}`,
                      selectedDigraph.isolatedSpeech
                    )
                  }
                >
                  <Volume2 className="h-5 w-5" />
                  <span>Nghe {selectedDigraph.isolatedSpeech}</span>
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
