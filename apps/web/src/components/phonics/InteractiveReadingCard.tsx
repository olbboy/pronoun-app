import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  getSpellAudioKeyForWord,
  spellSyllable,
  tokenizeVietnameseLine,
  type ReadingPassage,
  type ReadingQuestion,
} from '@vanvui/phonics-engine';
import { BookOpenText, CheckCircle2, HelpCircle, Sparkles, Volume2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { getLivingBookPage } from '@/data/livingBookPages';
import { IllustrationFrame } from './IllustrationCard';

const LivingBookPageStage = lazy(() =>
  import('@/components/three/LivingBookPageStage').then((m) => ({ default: m.LivingBookPageStage }))
);

interface InteractiveReadingCardProps {
  passage: ReadingPassage;
  onCompleteActivity?: () => void;
}

/**
 * Deep UI Module: Interactive SGK Tập Đọc & Câu Đố Reader (1990 Tập 1 & 1996 Tập 2).
 * - Studio bi-regional full passage narration (`readings/*`)
 * - Tap ANY Vietnamese word to see & hear its live Montessori phonetic breakdown
 * - Interactive `[?]` phoneme-hunt & comprehension/riddle questions directly matching SGK p.106–127!
 */
export function InteractiveReadingCard({ passage, onCompleteActivity }: InteractiveReadingCardProps) {
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [foundHuntWords, setFoundHuntWords] = useState<Set<string>>(() => new Set());
  const [answeredQuestions, setAnsweredQuestions] = useState<Record<string, { correct: boolean; message: string }>>({});
  const [listenedFull, setListenedFull] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const narrateTimerRef = useRef<number | null>(null);

  const livingPage = useMemo(() => getLivingBookPage(passage.id), [passage.id]);

  useEffect(() => {
    setSelectedWord(null);
    setFoundHuntWords(new Set());
    setAnsweredQuestions({});
    setListenedFull(false);
    setIsNarrating(false);
    if (narrateTimerRef.current) {
      window.clearTimeout(narrateTimerRef.current);
      narrateTimerRef.current = null;
    }
  }, [passage.id]);

  useEffect(() => {
    return () => {
      if (narrateTimerRef.current) window.clearTimeout(narrateTimerRef.current);
    };
  }, []);

  const huntQuestion = useMemo(
    () => passage.questions.find((q) => q.kind === 'phoneme_hunt'),
    [passage.questions]
  );
  const choiceQuestions = useMemo(
    () => passage.questions.filter((q) => q.kind !== 'phoneme_hunt'),
    [passage.questions]
  );

  const selectedSpelling = useMemo(
    () => (selectedWord ? spellSyllable(selectedWord) : null),
    [selectedWord]
  );

  const huntTargetCount = huntQuestion?.requiredCount ?? 3;
  const huntDone = !huntQuestion || foundHuntWords.size >= huntTargetCount;
  const allChoicesDone = choiceQuestions.every((q) => answeredQuestions[q.id]?.correct);

  function speakPassage() {
    setListenedFull(true);
    setIsNarrating(true);
    if (narrateTimerRef.current) window.clearTimeout(narrateTimerRef.current);
    narrateTimerRef.current = window.setTimeout(() => setIsNarrating(false), 12000);
    void audioEngine.playClipOrSpeak(passage.audioKey, passage.lines.join('. '));
  }

  function handleSelectFromStage(word: string) {
    const norm = word.normalize('NFC').trim().toLowerCase();
    // Check if the word in the 2.5D stage matches one of this passage's target rimes
    const sp = spellSyllable(norm);
    const matchedRime = passage.targetRimes.find((r) => sp.rime === r);
    handleTapWord(norm, matchedRime);
  }

  function handleTapWord(cleanWord: string, matchedRime?: string) {
    setSelectedWord(cleanWord);
    const clipKey = getSpellAudioKeyForWord(cleanWord);
    const sp = spellSyllable(cleanWord);

    if (huntQuestion && matchedRime && (huntQuestion.targetRimes ?? passage.targetRimes).includes(matchedRime)) {
      if (!foundHuntWords.has(cleanWord)) {
        const next = new Set(foundHuntWords);
        next.add(cleanWord);
        setFoundHuntWords(next);
        audioEngine.playSparklePop();
        if (next.size >= huntTargetCount && allChoicesDone) {
          onCompleteActivity?.();
        }
      } else {
        audioEngine.playWoodTap(520);
      }
    } else {
      audioEngine.playWoodTap(440);
    }

    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
  }

  function handlePickOption(q: ReadingQuestion, opt: NonNullable<ReadingQuestion['options']>[number]) {
    if (opt.correct) {
      audioEngine.playCelebrationChime();
      void audioEngine.playPraise('correct', { delayMs: 280 });
      const nextMap = {
        ...answeredQuestions,
        [q.id]: { correct: true, message: opt.explanation },
      };
      setAnsweredQuestions(nextMap);
      const nextAllDone = choiceQuestions.every((cq) => nextMap[cq.id]?.correct);
      if (nextAllDone && huntDone) {
        onCompleteActivity?.();
      }
    } else {
      audioEngine.playGentleBoing();
      void audioEngine.playPraise('retry', { delayMs: 260 });
      setAnsweredQuestions((prev) => ({
        ...prev,
        [q.id]: { correct: false, message: opt.explanation },
      }));
    }
  }

  const kindLabel =
    passage.kind === 'dong_dao'
      ? 'Đồng dao dân gian'
      : passage.kind === 'riddle'
        ? 'Câu đố vui'
        : passage.kind === 'story'
          ? 'Truyện ngắn'
          : 'Thơ luyện đọc';

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border border-border/80 bg-card p-5 shadow-craft-md sm:p-7">
        {/* Editorial Storybook Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            {!livingPage && passage.illustrationKey ? (
              <IllustrationFrame
                illustrationKey={passage.illustrationKey}
                alt={passage.title}
                priority
                className="h-24 w-24 shrink-0 rounded-[20px] shadow-craft-md sm:h-32 sm:w-32"
              />
            ) : null}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={passage.kind === 'riddle' ? 'honey' : 'jade'}>{kindLabel}</Badge>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
                {passage.title}
              </h2>
              <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
                {passage.sgkSource}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="honey"
            size="lg"
            onClick={speakPassage}
            className="min-h-14 shrink-0"
          >
            <Volume2 className="h-5 w-5" />
            <span>{listenedFull ? 'Nghe cô đọc lại' : 'Nghe cô đọc cả bài'}</span>
          </Button>
        </div>

        {/* 2.5D Living Picture-Book Stage (Bidirectional Word <-> World Sync) */}
        {livingPage ? (
          <div className="mt-4">
            <Suspense
              fallback={
                <div className="aspect-[16/9] w-full animate-pulse rounded-[1.75rem] bg-muted/80" />
              }
            >
              <LivingBookPageStage
                page={livingPage}
                highlightedWord={selectedWord}
                narrationActive={isNarrating}
                calmFocusMode={Boolean(huntQuestion && !huntDone && foundHuntWords.size > 0)}
                onSelectWord={handleSelectFromStage}
              />
            </Suspense>
          </div>
        ) : null}

        {/* Target Rimes Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold text-muted-foreground">
          <BookOpenText className="h-4 w-4 text-jade" />
          <span>Vần trọng tâm được tô màu:</span>
          {passage.targetRimes.map((r) => (
            <span
              key={r}
              className="rounded-full bg-coral-soft px-2.5 py-0.5 font-display text-xs font-extrabold text-coral-ink"
            >
              {r}
            </span>
          ))}
          <span className="text-muted-foreground/85">· Chạm bất kỳ tiếng nào để đánh vần!</span>
        </div>

        {/* Interactive Tap-to-Spell Poem / Riddle Lines */}
        <div className="mt-4 rounded-3xl border border-border/70 bg-background/85 bg-paper-dots p-4 sm:p-7">
          <div className="space-y-2 font-display text-[17px] font-bold leading-[1.55] text-foreground sm:text-2xl sm:leading-[1.6]">
            {passage.lines.map((line, lineIdx) => {
              const tokens = tokenizeVietnameseLine(line, passage.targetRimes);
              return (
                <p key={lineIdx} className="flex flex-wrap items-center gap-y-1">
                  {tokens.map((tok, tokIdx) => {
                    if (tok.kind === 'punct') return null;
                    const nextTok = tokens[tokIdx + 1];
                    const trailingPunct = nextTok?.kind === 'punct' ? nextTok.text.trim() : '';
                    const clean = tok.cleanWord ?? tok.text.toLowerCase();
                    const isFound = foundHuntWords.has(clean);
                    const isSelected = selectedWord === clean;

                    return (
                      <span key={tokIdx} className="mr-0.5 inline-flex items-baseline whitespace-nowrap sm:mr-1">
                        <button
                          type="button"
                          onClick={() => handleTapWord(clean, tok.matchedRime)}
                          className={cn(
                            'inline-flex min-h-10 min-w-[38px] items-center justify-center rounded-xl px-1.5 py-0.5 transition-[background-color,transform,box-shadow] duration-150 ease-[var(--ease-ui)] cursor-pointer enabled:active:scale-[0.96] sm:min-h-11 sm:min-w-11 sm:px-2 sm:py-1',
                            isFound
                              ? 'bg-bamboo-soft text-bamboo-ink ring-2 ring-bamboo/45 font-extrabold'
                              : tok.matchedRime
                                ? 'bg-coral-soft/80 text-coral-ink hover:bg-coral-soft font-extrabold'
                                : 'hover:bg-honey-soft/75',
                            isSelected && 'ring-2 ring-ocean/60 shadow-craft-sm'
                          )}
                        >
                          {tok.text}
                        </button>
                        {trailingPunct ? (
                          <span className="-ml-0.5 select-none text-muted-foreground">{trailingPunct}</span>
                        ) : null}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>
        </div>

        {/* Live Tap-to-Spell Phonetic Inspection Strip */}
        {selectedSpelling ? (
          <div
            role="status"
            className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-ocean/25 bg-ocean-soft/55 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-xl bg-card px-3.5 py-1.5 font-display text-2xl font-extrabold text-coral shadow-craft-sm">
                {selectedSpelling.raw}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedSpelling.steps.map((step, i) => (
                  <span
                    key={`${step.kind}-${i}`}
                    className={cn(
                      'rounded-lg px-2.5 py-1 font-display text-sm font-bold',
                      step.role === 'consonant' || step.role === 'digraph'
                        ? 'bg-ocean-soft text-ocean-ink'
                        : step.role === 'vowel'
                          ? 'bg-coral-soft text-coral-ink'
                          : step.role === 'tone'
                            ? 'bg-honey-soft text-honey-ink'
                            : 'bg-bamboo-soft text-bamboo-ink'
                    )}
                  >
                    {step.text}
                  </span>
                ))}
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() =>
                void audioEngine.playClipOrSpeak(
                  getSpellAudioKeyForWord(selectedSpelling.raw),
                  selectedSpelling.ttsText
                )
              }
            >
              <Volume2 className="h-4 w-4 text-coral" />
              <span>Đánh vần lại</span>
            </Button>
          </div>
        ) : null}
      </Card>

      {/* Classic SGK `[?]` Questions Section (Phoneme Hunt + Comprehension / Riddles) */}
      <div className="space-y-4">
        {huntQuestion ? (
          <Card className="border border-border/75 p-4 shadow-craft-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-ocean/30 bg-ocean-soft font-display text-base font-extrabold text-ocean-ink">
                  ?
                </span>
                <div>
                  <p className="font-display text-base font-extrabold text-foreground">
                    {huntQuestion.prompt}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground">{huntQuestion.hint}</p>
                </div>
              </div>

              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 font-display text-xs font-extrabold tabular-nums',
                  huntDone ? 'bg-bamboo-soft text-bamboo-ink' : 'bg-honey-soft text-honey-ink'
                )}
              >
                {huntDone ? <CheckCircle2 className="h-4 w-4 text-bamboo" /> : <Sparkles className="h-4 w-4 text-coral" />}
                <span>
                  {foundHuntWords.size}/{huntTargetCount} tiếng
                </span>
              </span>
            </div>

            {foundHuntWords.size > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {[...foundHuntWords].map((w) => (
                  <Badge key={w} variant="bamboo">
                    {w}
                  </Badge>
                ))}
              </div>
            ) : null}
          </Card>
        ) : null}

        {choiceQuestions.map((q) => {
          const result = answeredQuestions[q.id];
          return (
            <Card key={q.id} className="border border-border/75 p-4 shadow-craft-sm sm:p-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-jade/35 bg-jade-soft font-display text-base font-extrabold text-jade-ink">
                  <HelpCircle className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <p className="font-display text-base font-extrabold text-foreground sm:text-lg">
                    {q.prompt}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground">{q.hint}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {(q.options ?? []).map((opt) => {
                  const isSolvedRight = result?.correct && opt.correct;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handlePickOption(q, opt)}
                      className={cn(
                        'tile-tactile flex min-h-14 items-center gap-3 rounded-2xl border p-3.5 text-left font-display text-sm font-bold cursor-pointer',
                        isSolvedRight
                          ? 'tile-bamboo-solid border-bamboo'
                          : 'border-border/80 bg-background text-foreground shadow-craft-sm hover:bg-honey-soft/65'
                      )}
                    >
                      {opt.illustrationKey ? (
                        <IllustrationFrame
                          illustrationKey={opt.illustrationKey}
                          alt={opt.label}
                          className="h-11 w-11 shrink-0 rounded-xl"
                        />
                      ) : null}
                      <span className="leading-snug">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {result ? (
                <div
                  role="status"
                  className={cn(
                    'mt-3.5 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold',
                    result.correct
                      ? 'bg-bamboo-soft text-bamboo-ink'
                      : 'bg-honey-soft text-honey-ink'
                  )}
                >
                  {result.correct ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-bamboo" />
                  ) : (
                    <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-coral" />
                  )}
                  <span>{result.message}</span>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
