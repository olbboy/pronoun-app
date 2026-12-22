import { AppShell } from '@/components/layout/AppShell';
import { PhonemeTile } from '@/components/phonics/PhonemeTile';
import { SyllableStage } from '@/components/phonics/SyllableStage';
import { ToneContourChip } from '@/components/phonics/ToneContourChip';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import {
  blendSyllable,
  DIGRAPH_CATALOG,
  getRimeAudioKey,
  getSpellAudioKeyForWord,
  LETTER_CATALOG,
  RIME_CATALOG,
  spellSyllable,
  TONE_CATALOG,
  type RimeCodaGroup,
  type ToneId,
} from '@vanvui/phonics-engine';
import { Box, Sparkles } from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';
import { RemountOnContextRestore } from '@/components/three/RemountOnContextRestore';

const Phonics3DStage = lazy(() =>
  import('@/components/three/Phonics3DStage').then((m) => ({ default: m.Phonics3DStage }))
);

const SINGLE_CONSONANTS = LETTER_CATALOG.filter((l) => l.role === 'consonant');

const CODA_FILTERS: ReadonlyArray<{ id: 'all' | RimeCodaGroup; label: string }> = [
  { id: 'all', label: 'Tất cả vần ghép' },
  { id: 'nasal_nm', label: 'Đuôi -n / -m' },
  { id: 'nasal_ngnh', label: 'Đuôi -ng / -nh' },
  { id: 'checked', label: 'Vần đóng (-c, -t, -p, -ch)' },
  { id: 'offglide', label: 'Đuôi -i/-y/-o/-u' },
];

const MAGIC_PRESETS = [
  { label: 'bò', onset: 'b', rime: 'o', tone: 'huyen' as ToneId },
  { label: 'cá', onset: 'c', rime: 'a', tone: 'sac' as ToneId },
  { label: 'mèo', onset: 'm', rime: 'eo', tone: 'huyen' as ToneId },
  { label: 'kẻ (c → k)', onset: 'c', rime: 'e', tone: 'hoi' as ToneId },
  { label: 'ghế (g → gh)', onset: 'g', rime: 'ê', tone: 'sac' as ToneId },
];

export function BlendingLabPage() {
  const { state } = useAppStore();
  const [onset, setOnset] = useState<string | null>('b');
  const [rime, setRime] = useState<string>('a');
  const [tone, setTone] = useState<ToneId>('huyen');
  const [codaFilter, setCodaFilter] = useState<'all' | RimeCodaGroup>('all');
  const [show3D, setShow3D] = useState(true);

  const result = useMemo(() => blendSyllable(onset, rime, tone), [onset, rime, tone]);

  const simpleRimes = useMemo(() => RIME_CATALOG.filter((r) => r.family === 'simple'), []);
  const allCodaRimes = useMemo(() => RIME_CATALOG.filter((r) => r.family === 'coda'), []);
  const codaRimes = useMemo(
    () => (codaFilter === 'all' ? allCodaRimes : allCodaRimes.filter((r) => r.codaGroup === codaFilter)),
    [allCodaRimes, codaFilter]
  );
  const diphthongRimes = useMemo(
    () => RIME_CATALOG.filter((r) => (r.family === 'diphthong' || r.family === 'glide') && !r.isRare),
    []
  );
  const rareRimes = useMemo(() => RIME_CATALOG.filter((r) => r.isRare), []);

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Badge variant="default">Bàn Ghép Chữ Gỗ</Badge>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl short:mt-1 short:text-xl">
              Ghép âm, vần và dấu thanh
            </h1>
          </div>
          <Button
            type="button"
            variant={show3D ? 'honey' : 'outline'}
            size="sm"
            onClick={() => {
              audioEngine.playWoodTap(500);
              setShow3D((v) => !v);
            }}
            className="min-h-11 shrink-0 rounded-2xl"
          >
            <Box className="h-4 w-4" />
            <span>{show3D ? 'Ẩn Khối Gỗ 3D' : 'Hiện Khối Gỗ 3D'}</span>
          </Button>
        </div>

        {/* Live 3D Carved Wood Block Joinery Stage */}
        {show3D ? (
          <RemountOnContextRestore>
            <Suspense
              fallback={
                <div className="flex h-[280px] items-center justify-center rounded-3xl border border-border/80 bg-[#f6efe2] font-display text-sm font-bold text-muted-foreground sm:h-[340px]">
                  Đang dựng khối gỗ 3D...
                </div>
              }
            >
              <Phonics3DStage
                onset={onset}
                rime={rime}
                tone={tone}
                resultWord={result.valid ? result.word : `${onset ?? ''}${rime}`}
                spellingDisplay={result.valid ? result.spelling.displayText : ''}
                meaningHint={result.valid ? result.autoFixed?.kidExplanation || 'Chạm từng khối gỗ để nghe đánh vần!' : result.kidHint}
                autoFixedNote={result.valid ? result.autoFixed?.kidExplanation ?? null : null}
                heightClassName="h-[280px] sm:h-[340px]"
                onBlockTap={(part) => {
                  audioEngine.playWoodTap(520);
                  if (part === 'result' && result.valid) {
                    const sp = spellSyllable(result.word);
                    void audioEngine.playClipOrSpeak(getSpellAudioKeyForWord(result.word), sp.ttsText);
                  } else if (part === 'onset' && onset) {
                    const dg = DIGRAPH_CATALOG.find((d) => d.digraph === onset);
                    const lt = LETTER_CATALOG.find((l) => l.letter === onset);
                    if (dg) void audioEngine.playClipOrSpeak(`digraphs/${dg.id}`, dg.isolatedSpeech);
                    else if (lt) void audioEngine.playClipOrSpeak(`letters/${lt.id}`, lt.isolatedSpeech);
                  } else if (part === 'rime') {
                    void audioEngine.playClipOrSpeak(getRimeAudioKey(rime), rime);
                  } else if (part === 'tone') {
                    const tm = TONE_CATALOG.find((t) => t.id === tone);
                    if (tm) void audioEngine.playClipOrSpeak(`tones/${tone}`, tm.name);
                  }
                }}
              />
            </Suspense>
          </RemountOnContextRestore>
        ) : null}

        {/* Sticky Live Blending Result Stage */}
        <SyllableStage
          onset={onset}
          rime={rime}
          result={result}
          showPhoneticHints={state.settings.showPhoneticHints}
        />

        {/* Quick Discovery Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-coral" /> Gợi ý khám phá:
          </span>
          {MAGIC_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                audioEngine.playWoodTap(520);
                setOnset(p.onset);
                setRime(p.rime);
                setTone(p.tone);
              }}
              className="min-h-10 rounded-full border border-border bg-card px-3.5 py-1.5 font-display text-xs font-bold text-foreground shadow-craft-sm transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] hover:bg-honey-soft enabled:active:scale-[0.96] cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* 6 Tones Selector Row */}
        <Card className="p-4 sm:p-5">
          <p className="mb-3 font-display text-sm font-bold text-honey-ink">
            Chọn Thanh điệu (6 đường cong cao độ)
          </p>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {TONE_CATALOG.map((t) => (
              <ToneContourChip
                key={t.id}
                tone={t}
                compact
                selected={tone === t.id}
                onClick={() => {
                  audioEngine.playToneContour(t.id);
                  setTone(t.id);
                }}
              />
            ))}
          </div>
        </Card>

        {/* Two-Column Tactile Montessori Trays */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Onset Tray (Blue) */}
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-display text-sm font-bold text-ocean-ink">Khay Âm Đầu (Phụ âm)</p>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playWoodTap(360);
                  setOnset(null);
                }}
                className="min-h-10 rounded-xl border border-border px-3 font-display text-xs font-bold text-muted-foreground hover:bg-muted cursor-pointer"
              >
                {onset === null ? 'Không dùng âm đầu' : 'Bỏ âm đầu'}
              </button>
            </div>

            <Tabs defaultValue="single">
              <TabsList className="w-full justify-start">
                <TabsTrigger value="single">17 Phụ âm đơn</TabsTrigger>
                <TabsTrigger value="digraph">11 Phụ âm ghép</TabsTrigger>
              </TabsList>

              <TabsContent value="single">
                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                  {SINGLE_CONSONANTS.map((l) => (
                    <PhonemeTile
                      key={l.id}
                      label={l.letter}
                      sublabel={l.phoneme}
                      roleType="consonant"
                      size="md"
                      selected={onset === l.letter}
                      onClick={() => {
                        setOnset(l.letter);
                        void audioEngine.playClipOrSpeak(`letters/${l.id}`, l.isolatedSpeech);
                      }}
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="digraph">
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {DIGRAPH_CATALOG.map((d) => (
                    <PhonemeTile
                      key={d.id}
                      label={d.digraph}
                      sublabel={d.phoneme}
                      roleType="digraph"
                      size="md"
                      selected={onset === d.digraph}
                      onClick={() => {
                        setOnset(d.digraph);
                        void audioEngine.playClipOrSpeak(`digraphs/${d.id}`, d.isolatedSpeech);
                      }}
                    />
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </Card>

          {/* Rime Tray (Coral) */}
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-display text-sm font-bold text-coral-ink">
                Khay Vần ({RIME_CATALOG.length} vần Tiếng Việt)
              </p>
            </div>

            <Tabs defaultValue="simple">
              <TabsList className="grid w-full grid-cols-2 gap-1 sm:grid-cols-4">
                <TabsTrigger value="simple" className="px-2 text-xs sm:text-sm">Nguyên âm ({simpleRimes.length})</TabsTrigger>
                <TabsTrigger value="coda" className="px-2 text-xs sm:text-sm">Vần ghép ({allCodaRimes.length})</TabsTrigger>
                <TabsTrigger value="diphthong" className="px-2 text-xs sm:text-sm">Vần đôi ({diphthongRimes.length})</TabsTrigger>
                <TabsTrigger value="rare" className="px-2 text-xs sm:text-sm">Ít dùng ({rareRimes.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="simple">
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {simpleRimes.map((r) => (
                    <PhonemeTile
                      key={r.id}
                      label={r.rime}
                      roleType="vowel"
                      size="lg"
                      selected={rime === r.rime}
                      onClick={() => {
                        setRime(r.rime);
                        void audioEngine.playClipOrSpeak(getRimeAudioKey(r.rime), r.ttsText);
                      }}
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="coda" className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {CODA_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setCodaFilter(f.id)}
                      className={`min-h-11 rounded-xl px-3 py-1.5 font-display text-xs font-bold transition-colors cursor-pointer ${
                        codaFilter === f.id
                          ? 'bg-coral text-primary-foreground shadow-craft-sm'
                          : 'border border-border bg-background text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="grid max-h-[380px] grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
                  {codaRimes.map((r) => (
                    <PhonemeTile
                      key={r.id}
                      label={r.rime}
                      roleType="vowel"
                      size="md"
                      selected={rime === r.rime}
                      onClick={() => {
                        setRime(r.rime);
                        void audioEngine.playClipOrSpeak(getRimeAudioKey(r.rime), r.ttsText);
                      }}
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="diphthong">
                <div className="grid max-h-[380px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                  {diphthongRimes.map((r) => (
                    <PhonemeTile
                      key={r.id}
                      label={r.rime}
                      roleType="vowel"
                      size="md"
                      selected={rime === r.rime}
                      onClick={() => {
                        setRime(r.rime);
                        void audioEngine.playClipOrSpeak(getRimeAudioKey(r.rime), r.ttsText);
                      }}
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="rare">
                <p className="mb-2.5 text-xs font-semibold text-muted-foreground">
                  Các vần ít gặp hơn để bé khám phá thêm:
                </p>
                <div className="grid max-h-[380px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                  {rareRimes.map((r) => (
                    <PhonemeTile
                      key={r.id}
                      label={r.rime}
                      sublabel={r.exampleWord}
                      roleType="vowel"
                      size="md"
                      selected={rime === r.rime}
                      onClick={() => {
                        setRime(r.rime);
                        void audioEngine.playClipOrSpeak(getRimeAudioKey(r.rime), r.ttsText);
                      }}
                    />
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
