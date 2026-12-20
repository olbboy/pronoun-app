import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  getSpellAudioKeyForWord,
  spellSyllable,
  tokenizeVietnameseLine,
  type ReadingQuestion,
  type StoryTale,
} from '@vanvui/phonics-engine';
import {
  BookOpenText,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { IllustrationFrame } from './IllustrationCard';

interface StoryTaleCardProps {
  story: StoryTale;
}

/**
 * Deep UI Module: Interactive Vietnamese Classic Story Reader ("Truyện Kể").
 * - Bi-regional studio storytelling narration (`stories/tr-01..34`)
 * - Numbered chapter reader where EVERY Vietnamese word speaks its live Montessori syllable spelling
 * - Warm "Từ hay của bé" vocabulary cards + "Ý nghĩa câu chuyện" + interactive comprehension questions
 */
export function StoryTaleCard({ story }: StoryTaleCardProps) {
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [isNarrating, setIsNarrating] = useState(false);
  const [progress, setProgress] = useState<{ current: number; duration: number } | null>(null);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [answered, setAnswered] = useState<
    Record<string, { correct: boolean; message: string; label: string }>
  >({});

  useEffect(() => {
    setSelectedWord(null);
    setIsNarrating(false);
    setProgress(null);
    setActiveChapterIdx(0);
    setAnswered({});
    return () => {
      audioEngine.stopAll();
    };
  }, [story.id]);

  const selectedSpelling = useMemo(
    () => (selectedWord ? spellSyllable(selectedWord) : null),
    [selectedWord]
  );

  const activeChapter = story.chapters[activeChapterIdx] ?? story.chapters[0];

  function formatSec(sec: number): string {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function handleNarrateToggle() {
    if (isNarrating) {
      audioEngine.stopAll();
      setIsNarrating(false);
      setProgress(null);
      return;
    }
    const timings = audioEngine.getClipTimings(story.audioKey);
    const fallbackText = [
      story.title,
      ...story.chapters.flatMap((ch) => ch.paragraphs),
      story.moral,
    ].join('. ');
    setIsNarrating(true);
    void audioEngine
      .playClipOrSpeak(story.audioKey, fallbackText, {
        onTimeUpdate: (cur, dur) => {
          setProgress({ current: cur, duration: dur });
          const matched = timings.find(
            (t) => t.kind === 'chapter' && cur >= Math.max(0, t.start - 0.1) && cur <= t.end + 0.35
          );
          if (matched) {
            const idx = story.chapters.findIndex((c) => c.number === matched.number);
            if (idx >= 0) setActiveChapterIdx(idx);
          }
        },
      })
      .finally(() => {
        setIsNarrating(false);
        setProgress(null);
      });
  }

  function handlePlayActiveChapter() {
    if (!activeChapter) return;
    audioEngine.playWoodTap(490);
    const timings = audioEngine.getClipTimings(story.audioKey);
    const slot = timings.find((t) => t.kind === 'chapter' && t.number === activeChapter.number);
    const fallbackText = activeChapter.paragraphs.join(' ');
    setIsNarrating(true);
    void audioEngine
      .playClipOrSpeak(
        slot ? story.audioKey : null,
        fallbackText,
        slot
          ? {
              startSec: Math.max(0, slot.start - 0.05),
              endSec: slot.end + 0.2,
              onTimeUpdate: (cur, dur) => setProgress({ current: cur, duration: dur }),
            }
          : undefined
      )
      .finally(() => {
        setIsNarrating(false);
        setProgress(null);
      });
  }

  function handleTapWord(cleanWord: string) {
    setSelectedWord(cleanWord);
    setIsNarrating(false);
    setProgress(null);
    audioEngine.playWoodTap(460);
    const clipKey = getSpellAudioKeyForWord(cleanWord);
    const sp = spellSyllable(cleanWord);
    void audioEngine.playClipOrSpeak(clipKey, sp.ttsText);
  }

  function handlePickOption(
    q: ReadingQuestion,
    opt: NonNullable<ReadingQuestion['options']>[number]
  ) {
    setIsNarrating(false);
    setProgress(null);
    setAnswered((prev) => ({
      ...prev,
      [q.id]: { correct: opt.correct, message: opt.explanation, label: opt.label },
    }));
    if (opt.correct) {
      audioEngine.playCelebrationChime();
      void audioEngine.playPraise('correct', { delayMs: 280 });
    } else {
      audioEngine.playGentleBoing();
      void audioEngine.playPraise('retry', { delayMs: 240 });
    }
  }

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden rounded-[28px] border border-border/80 bg-card p-5 shadow-craft-md sm:p-7">
        {/* Storybook Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4 sm:gap-5">
            <IllustrationFrame
              illustrationKey={story.illustrationKey}
              alt={story.title}
              priority
              className="h-28 w-28 shrink-0 rounded-[22px] shadow-craft-md sm:h-36 sm:w-36"
            />
            <div className="min-w-0 pt-0.5">
              <Badge variant="plum">
                Truyện {story.storyNumber} · {story.themeLabel}
              </Badge>
              <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight text-foreground sm:text-3xl">
                {story.title}
              </h2>
              <p className="mt-1 text-sm font-semibold leading-relaxed text-muted-foreground">
                {story.subtitle}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant={isNarrating ? 'outline' : 'honey'}
            size="lg"
            onClick={handleNarrateToggle}
            className="min-h-14 shrink-0"
          >
            {isNarrating ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                <span>Dừng kể</span>
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5" />
                <span>Nghe cô kể chuyện</span>
              </>
            )}
          </Button>
        </div>

        {/* Live Audio Progress Ribbon (only when narrating) */}
        {isNarrating && progress && progress.duration > 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-plum/25 bg-plum-soft/45 px-3.5 py-2">
            <span className="font-display text-xs font-extrabold text-plum-ink">
              Đang kể phần {activeChapter?.number ?? 1}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-background/80">
              <div
                className="h-full rounded-full bg-plum transition-[width] duration-200 ease-out"
                style={{
                  width: `${Math.min(100, Math.round((progress.current / progress.duration) * 100))}%`,
                }}
              />
            </div>
            <span className="font-display text-xs font-bold tabular-nums text-muted-foreground">
              {formatSec(progress.current)} / {formatSec(progress.duration)}
            </span>
          </div>
        ) : null}

        {/* Chapter Switcher + Per-Chapter Listen + Tap-to-Spell Helper */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-muted/45 px-3.5 py-2.5">
          {story.chapters.length > 1 ? (
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Phần truyện">
              {story.chapters.map((ch, idx) => (
                <button
                  key={ch.number}
                  type="button"
                  role="tab"
                  aria-selected={activeChapterIdx === idx}
                  onClick={() => {
                    audioEngine.playWoodTap(490);
                    setActiveChapterIdx(idx);
                  }}
                  className={cn(
                    'min-h-11 rounded-full px-4 py-1 font-display text-xs font-extrabold transition-[background-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                    activeChapterIdx === idx
                      ? 'bg-plum text-primary-foreground shadow-craft-sm'
                      : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  Phần {ch.number}
                </button>
              ))}
              <button
                type="button"
                onClick={handlePlayActiveChapter}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-plum/30 bg-card px-3.5 py-1 font-display text-xs font-extrabold text-plum-ink transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] hover:bg-plum-soft/50 enabled:active:scale-[0.96] cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Nghe phần {activeChapter?.number ?? 1}</span>
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-muted-foreground">
              <BookOpenText className="h-4 w-4 text-plum" /> Chạm vào bất kỳ chữ nào để nghe đánh vần
            </span>
          )}

          {selectedSpelling ? (
            <button
              type="button"
              onClick={() => handleTapWord(selectedSpelling.raw)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ocean-soft px-3.5 py-1 font-display text-xs font-extrabold text-ocean-ink transition-transform duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>
                {selectedSpelling.raw}: {selectedSpelling.displayText}
              </span>
            </button>
          ) : (
            <span className="text-xs font-semibold text-muted-foreground">
              Chạm chữ để nghe đánh vần từng nhịp
            </span>
          )}
        </div>

        {/* Active Chapter Reading Surface */}
        {activeChapter ? (
          <div className="mt-4 space-y-3.5 rounded-[22px] border border-border/75 bg-background/85 p-4 sm:p-6">
            {activeChapter.paragraphs.map((para, pIdx) => {
              const tokens = tokenizeVietnameseLine(para, story.targetRimes);
              return (
                <p
                  key={pIdx}
                  className="flex flex-wrap items-center gap-y-1 font-sans text-base font-medium leading-relaxed text-foreground sm:text-lg"
                >
                  {tokens.map((tok, tokIdx) => {
                    if (tok.kind === 'punct') return null;
                    const nextTok = tokens[tokIdx + 1];
                    const trailingPunct = nextTok?.kind === 'punct' ? nextTok.text.trim() : '';
                    const clean = tok.cleanWord ?? tok.text.toLowerCase();
                    const isSelected = selectedWord === clean;

                    return (
                      <span
                        key={tokIdx}
                        className="inline-flex items-baseline whitespace-nowrap"
                      >
                        <button
                          type="button"
                          onClick={() => handleTapWord(clean)}
                          className={cn(
                            'inline-flex min-h-10 min-w-[38px] items-center justify-center rounded-lg px-1 py-0.5 transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                            tok.matchedRime
                              ? 'bg-coral-soft/65 font-bold text-coral-ink hover:bg-coral-soft'
                              : 'hover:bg-honey-soft/70',
                            isSelected && 'bg-ocean-soft/80 ring-2 ring-ocean/50'
                          )}
                        >
                          {tok.text}
                        </button>
                        {trailingPunct ? (
                          <span className="-ml-0.5 select-none text-muted-foreground">
                            {trailingPunct}
                          </span>
                        ) : null}
                      </span>
                    );
                  })}
                </p>
              );
            })}

            {/* Next / Previous Chapter Controls for Easy Page Turning */}
            {story.chapters.length > 1 ? (
              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  disabled={activeChapterIdx === 0}
                  onClick={() => {
                    audioEngine.playWoodTap(450);
                    setActiveChapterIdx((i) => Math.max(0, i - 1));
                  }}
                >
                  Phần trước
                </Button>
                <span className="font-display text-xs font-bold tabular-nums text-muted-foreground">
                  Phần {activeChapterIdx + 1} / {story.chapters.length}
                </span>
                <Button
                  type="button"
                  variant="ocean"
                  size="sm"
                  className="min-h-11"
                  disabled={activeChapterIdx >= story.chapters.length - 1}
                  onClick={() => {
                    audioEngine.playWoodTap(520);
                    setActiveChapterIdx((i) => Math.min(story.chapters.length - 1, i + 1));
                  }}
                >
                  Phần tiếp theo
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* "Từ hay của bé" Vocabulary Pills */}
        {story.glossary.length > 0 ? (
          <div className="mt-4 rounded-[20px] border border-honey/40 bg-honey-soft/45 p-4">
            <p className="font-display text-xs font-extrabold uppercase tracking-wider text-honey-ink">
              Từ hay của bé
            </p>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {story.glossary.map((g) => (
                <div
                  key={g.word}
                  className="rounded-xl border border-honey/30 bg-card/90 px-3 py-2 text-sm"
                >
                  <strong className="font-display text-foreground">{g.word}:</strong>{' '}
                  <span className="text-muted-foreground">{g.meaning}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Warm Story Moral Takeaway */}
        <div className="mt-4 flex items-start gap-3 rounded-[20px] border border-jade/35 bg-jade-soft/50 p-4">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-jade text-primary-foreground shadow-craft-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-xs font-extrabold uppercase tracking-wider text-jade-ink">
              Ý nghĩa câu chuyện
            </p>
            <p className="mt-0.5 font-display text-base font-bold leading-relaxed text-foreground">
              {story.moral}
            </p>
          </div>
        </div>
      </Card>

      {/* Interactive Story Comprehension Questions */}
      {story.questions.length > 0 ? (
        <Card className="rounded-[28px] border border-border/80 bg-card p-5 shadow-craft-md sm:p-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-plum" />
            <h3 className="font-display text-xl font-extrabold text-foreground">
              Cùng trò chuyện sau khi nghe truyện
            </h3>
          </div>

          <div className="mt-4 space-y-4">
            {story.questions.map((q) => {
              const ans = answered[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-[20px] border border-border/75 bg-background/80 p-4"
                >
                  <p className="font-display text-base font-extrabold text-foreground sm:text-lg">
                    {q.prompt}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground">{q.hint}</p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {(q.options ?? []).map((opt) => {
                      const isPicked = ans?.label === opt.label;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handlePickOption(q, opt)}
                          className={cn(
                            'flex min-h-12 items-center justify-center rounded-2xl border px-3.5 py-2.5 text-center font-display text-sm font-bold transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer',
                            isPicked && opt.correct
                              ? 'border-bamboo bg-bamboo text-primary-foreground shadow-craft-sm'
                              : isPicked && !opt.correct
                                ? 'border-honey bg-honey-soft text-honey-ink'
                                : 'border-border/80 bg-card text-foreground hover:bg-muted/70'
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {ans ? (
                    <div
                      role="status"
                      className={cn(
                        'mt-3 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold',
                        ans.correct
                          ? 'bg-bamboo-soft text-bamboo-ink'
                          : 'bg-honey-soft text-honey-ink'
                      )}
                    >
                      {ans.correct ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                      <span>{ans.message}</span>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
