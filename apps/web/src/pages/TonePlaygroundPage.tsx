import { AppShell } from '@/components/layout/AppShell';
import { ToneContourChip } from '@/components/phonics/ToneContourChip';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  applyToneToSyllable,
  findWordItem,
  getSpellAudioKeyForWord,
  spellSyllable,
  TONE_CATALOG,
  type ToneId,
} from '@vanvui/phonics-engine';
import { Volume2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { RemountOnContextRestore } from '@/components/three/RemountOnContextRestore';

const ToneRollercoaster3D = lazy(() =>
  import('@/components/three/ToneRollercoaster3D').then((m) => ({ default: m.ToneRollercoaster3D }))
);

const BASE_FAMILIES = [
  { base: 'ba', label: 'ba · bà · bá...' },
  { base: 'ma', label: 'ma · mà · má...' },
  { base: 'ca', label: 'ca · cà · cá...' },
  { base: 'bo', label: 'bo · bò · bó...' },
  { base: 'co', label: 'co · cò · có...' },
  { base: 'la', label: 'la · là · lá...' },
  { base: 'me', label: 'me · mè · mé...' },
] as const;

export function TonePlaygroundPage() {
  const [base, setBase] = useState<string>('ba');
  const [toneId, setToneId] = useState<ToneId>('huyen');

  const activeTone = TONE_CATALOG.find((t) => t.id === toneId)!;
  const word = applyToneToSyllable(base, toneId);
  const spelling = spellSyllable(word);
  const wordItem = findWordItem(word);

  function handleSelectTone(nextTone: ToneId) {
    setToneId(nextTone);
    audioEngine.playToneContour(nextTone);
    const nextWord = applyToneToSyllable(base, nextTone);
    const clipKey = getSpellAudioKeyForWord(nextWord);
    const sp = spellSyllable(nextWord);
    window.setTimeout(() => {
      void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
    }, 360);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <Badge variant="honey">Đồi 6 Dấu Thanh</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-foreground sm:text-4xl short:mt-1 short:text-xl">
            Nghe 6 dấu thanh lên xuống thật vui
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base short:hidden">
            Chạm từng dấu thanh để nghe âm điệu lên xuống và xem nghĩa của tiếng thay đổi kỳ diệu thế nào nhé.
          </p>
        </div>

        {/* Word Family Selector */}
        <div className="flex flex-wrap gap-2">
          {BASE_FAMILIES.map((f) => (
            <button
              key={f.base}
              type="button"
              onClick={() => {
                audioEngine.playWoodTap(460);
                setBase(f.base);
              }}
              className={cn(
                'min-h-11 rounded-2xl px-4 font-display text-sm font-bold transition-colors cursor-pointer',
                base === f.base
                  ? 'tile-coral-solid tile-tactile'
                  : 'border border-border bg-card text-foreground shadow-craft-sm hover:bg-muted'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 3D Sculpted Wooden Tone Rollercoaster */}
        <RemountOnContextRestore>
          <Suspense
            fallback={
              <div className="flex h-[280px] items-center justify-center rounded-3xl border border-border/80 bg-[#f6efe2] font-display text-sm font-bold text-muted-foreground sm:h-[330px]">
                Đang chuẩn bị Đồi Thanh Điệu 3D...
              </div>
            }
          >
            <ToneRollercoaster3D
              baseSyllable={base}
              activeTone={toneId}
              heightClassName="h-[260px] sm:h-[330px]"
              onSelectTone={handleSelectTone}
            />
          </Suspense>
        </RemountOnContextRestore>

        {/* Signature Acoustic Pitch Hill Stage */}
        <Card className="overflow-hidden p-4 sm:p-8">
          <div className="grid items-center gap-6 md:grid-cols-12">
            <div className="min-w-0 text-center md:col-span-5 md:text-left">
              <Badge variant="honey">{activeTone.name}</Badge>
              <p className="mt-3 font-display text-7xl font-extrabold leading-[1.24] text-coral">
                {word}
              </p>
              <p className="mt-2 font-display text-lg font-bold text-ocean-ink">
                {spelling.displayText}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                <strong className="text-foreground">{activeTone.metaphor}:</strong> {activeTone.kidAction}.
              </p>
              {wordItem ? (
                <p className="mt-2 rounded-xl bg-bamboo-soft/75 px-3 py-2 text-sm font-semibold text-bamboo-ink">
                  {wordItem.sentence}
                </p>
              ) : null}

              <Button
                type="button"
                variant="honey"
                size="lg"
                className="mt-5 w-full whitespace-normal sm:w-auto"
                onClick={() => handleSelectTone(toneId)}
              >
                <Volume2 className="h-5 w-5 shrink-0" />
                <span>Nghe lại giai điệu & đánh vần</span>
              </Button>
            </div>

            {/* Interactive SVG Acoustic Pitch Hill */}
            <div className="min-w-0 md:col-span-7">
              <div className="rounded-3xl border border-honey/40 bg-honey-soft/50 p-4 sm:p-6">
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-honey-ink">
                  <span>Giọng cao</span>
                  <span>Đường nét {activeTone.name.toLowerCase()}</span>
                </div>
                <svg viewBox="0 0 100 60" className="h-44 w-full overflow-visible sm:h-52" role="img" aria-label={`Đường cong cao độ ${activeTone.name}`}>
                  {/* Soft musical staff lines */}
                  <line x1="4" y1="12" x2="96" y2="12" stroke="rgba(44,33,27,0.1)" strokeDasharray="2 3" />
                  <line x1="4" y1="30" x2="96" y2="30" stroke="rgba(44,33,27,0.12)" strokeDasharray="2 3" />
                  <line x1="4" y1="48" x2="96" y2="48" stroke="rgba(44,33,27,0.1)" strokeDasharray="2 3" />

                  <path
                    d={activeTone.contourPath}
                    fill="none"
                    stroke="#E25A42"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Golden sun-bird dot emphasizing tone start & target height */}
                  <circle cx="10" cy={activeTone.id === 'sac' ? 44 : activeTone.id === 'huyen' ? 18 : activeTone.id === 'hoi' ? 26 : activeTone.id === 'nga' ? 34 : activeTone.id === 'nang' ? 24 : 30} r="4.5" fill="#D99316" />
                  {activeTone.id === 'nang' ? (
                    <circle cx="72" cy="52" r="5.5" fill="#E25A42" />
                  ) : (
                    <circle cx="90" cy={activeTone.id === 'sac' ? 12 : activeTone.id === 'huyen' ? 46 : activeTone.id === 'hoi' ? 22 : activeTone.id === 'nga' ? 10 : 30} r="5.5" fill="#E25A42" />
                  )}
                </svg>
                <div className="mt-1 flex items-center justify-between text-xs font-bold text-honey-ink">
                  <span>Giọng trầm</span>
                  <span>Bắt đầu → Kết thúc</span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* 6 Interactive Tone Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TONE_CATALOG.map((t) => {
            const sample = applyToneToSyllable(base, t.id);
            return (
              <ToneContourChip
                key={t.id}
                tone={t}
                exampleOverride={sample}
                selected={toneId === t.id}
                onClick={() => handleSelectTone(t.id)}
              />
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
