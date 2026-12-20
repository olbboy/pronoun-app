import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { audioEngine } from '@/lib/audio-engine';
import { cn } from '@/lib/utils';
import {
  DIGRAPH_CATALOG,
  findWordItem,
  getRimeAudioKey,
  getSpellAudioKeyForWord,
  LETTER_CATALOG,
  spellRime,
  spellSyllable,
  stripTone,
  tokenizeVietnameseLine,
  type AnchorLadder,
} from '@vanvui/phonics-engine';
import { ArrowRight, BookOpen, PencilLine, Puzzle, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { IllustrationFrame } from './IllustrationCard';

interface SgkAnchorBoardProps {
  title: string;
  sgkBadge: string;
  ladders: AnchorLadder[];
  applicationWords: string[];
  poemExcerpt?: {
    title: string;
    lines: string[];
    targetRimes: string[];
    audioKey?: string;
  };
  compact?: boolean;
}

function playFocusAudio(token: string, role: AnchorLadder['role']) {
  if (role === 'digraph') {
    const d = DIGRAPH_CATALOG.find((item) => item.digraph === token);
    if (d) {
      void audioEngine.playClipOrSpeak(`digraphs/${d.id}`, d.isolatedSpeech);
      return;
    }
  }
  if (role === 'vowel' || role === 'consonant') {
    const l = LETTER_CATALOG.find((item) => item.letter === token);
    if (l) {
      void audioEngine.playClipOrSpeak(`letters/${l.id}`, l.isolatedSpeech);
      return;
    }
  }
  const rimeKey = getRimeAudioKey(token);
  const spelled = spellRime(token);
  void audioEngine.playClipOrSpeak(rimeKey, spelled.ttsText);
}

function playSyllableWord(word: string) {
  const clean = word.trim().toLowerCase();
  const spellKey = getSpellAudioKeyForWord(clean);
  const item = findWordItem(clean);
  if (spellKey) {
    void audioEngine.playClipOrSpeak(spellKey, spellSyllable(clean).ttsText);
    return;
  }
  if (item) {
    void audioEngine.playClipOrSpeak(`words/${item.slug}`, item.word);
    return;
  }
  void audioEngine.playClipOrSpeak(null, spellSyllable(clean).ttsText);
}

function HighlightFocusText({
  text,
  focus,
  role,
}: {
  text: string;
  focus: string;
  role: AnchorLadder['role'];
}) {
  const normText = text.normalize('NFC');
  const chars = [...normText];
  const baseChars = chars.map((ch) => stripTone(ch).base);
  const baseStr = baseChars.join('');
  const focusBase = stripTone(focus).base;

  // Prefer matching inside the last word (the focus syllable) if phrase has multiple words
  const lastSpaceIdx = baseStr.lastIndexOf(' ');
  const searchStart = lastSpaceIdx >= 0 ? lastSpaceIdx + 1 : 0;
  let idx = baseStr.indexOf(focusBase, searchStart);
  if (idx === -1) idx = baseStr.indexOf(focusBase);

  const highlightClass =
    role === 'consonant' || role === 'digraph' ? 'text-ocean' : 'text-coral';

  if (idx === -1 || focusBase.length === 0) {
    return <span>{normText}</span>;
  }

  return (
    <span>
      {chars.slice(0, idx).join('')}
      <span className={cn('font-extrabold underline decoration-2 underline-offset-4', highlightClass)}>
        {chars.slice(idx, idx + focusBase.length).join('')}
      </span>
      {chars.slice(idx + focusBase.length).join('')}
    </span>
  );
}

/**
 * Deep UI Module: Picture-First Vietnamese Storybook Discovery Flashcards (Ages 3–6).
 * Replaces dense textbook tables with large sunlit gouache flashcards, giant wooden phoneme tiles,
 * and 3-step visual zoom-in stepping stones (`cái ca → ca → a`) that speak on every tap.
 */
export function SgkAnchorBoard({
  title,
  sgkBadge,
  ladders,
  applicationWords,
  poemExcerpt,
  compact = false,
}: SgkAnchorBoardProps) {
  const [activeSpellingWord, setActiveSpellingWord] = useState<string | null>(null);
  const [activeStoneKey, setActiveStoneKey] = useState<string | null>(null);
  const activeSpelling = activeSpellingWord ? spellSyllable(activeSpellingWord) : null;

  return (
    <div className="space-y-5">
      {/* Warm Storybook Header + Compact Kid Activity Badges */}
      <div className="flex flex-col items-center justify-between gap-2.5 text-center sm:flex-row sm:text-left">
        <div>
          <Badge variant="jade">{sgkBadge}</Badge>
          {!compact ? (
            <h2 className="mt-1.5 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              Cùng làm quen: {title}
            </h2>
          ) : null}
        </div>

        <div
          aria-label="Hoạt động trong bài"
          className="inline-flex shrink-0 flex-nowrap items-center justify-center gap-2 whitespace-nowrap rounded-full border border-border/70 bg-card/90 px-3.5 py-2 text-xs font-bold text-muted-foreground shadow-craft-sm"
        >
          <span className="inline-flex items-center gap-1 text-coral-ink">
            <BookOpen className="h-3.5 w-3.5" /> Nghe
          </span>
          <span aria-hidden="true" className="opacity-35">·</span>
          <span className="inline-flex items-center gap-1 text-ocean-ink">
            <Puzzle className="h-3.5 w-3.5" /> Ghép
          </span>
          <span aria-hidden="true" className="opacity-35">·</span>
          <span className="inline-flex items-center gap-1 text-bamboo-ink">
            <PencilLine className="h-3.5 w-3.5" /> Tô chữ
          </span>
        </div>
      </div>

      {/* Picture-First Storybook Flashcards */}
      <div
        className={cn(
          'grid gap-4',
          ladders.length >= 2 ? 'md:grid-cols-2' : 'mx-auto max-w-lg grid-cols-1'
        )}
      >
        {ladders.map((ladder) => {
          const isConsonant = ladder.role === 'consonant' || ladder.role === 'digraph';
          const accentTile = isConsonant ? 'tile-ocean' : 'tile-coral';
          const accentSoft = isConsonant
            ? 'bg-ocean-soft/65 border-ocean/20 text-ocean-ink'
            : 'bg-coral-soft/65 border-coral/20 text-coral-ink';
          const accentRing = isConsonant ? 'ring-ocean/45' : 'ring-coral/45';
          const cardId = `${ladder.targetToken}-${ladder.syllable}`;

          return (
            <Card
              key={cardId}
              className="relative overflow-hidden rounded-[28px] border border-border/75 bg-card p-4 shadow-craft-md sm:p-5"
            >
              {/* Picture-First Hero Row: Large Gouache Artwork + Giant Tactile Phoneme Tile */}
              <div className="flex items-center gap-4">
                {ladder.illustrationKey ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSpellingWord(ladder.syllable);
                      setActiveStoneKey(`${cardId}-phrase`);
                      playSyllableWord(ladder.syllable);
                    }}
                    aria-label={`Nghe từ ${ladder.phrase}`}
                    className="group relative shrink-0 rounded-[20px] transition-transform duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer"
                  >
                    <IllustrationFrame
                      illustrationKey={ladder.illustrationKey}
                      alt={ladder.phrase}
                      priority
                      className="h-24 w-24 rounded-[20px] shadow-craft-sm sm:h-28 sm:w-28"
                    />
                    <span className="absolute -bottom-1.5 -right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-honey text-foreground shadow-craft-sm ring-2 ring-card">
                      <Volume2 className="h-4 w-4" />
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSpellingWord(ladder.syllable);
                      setActiveStoneKey(`${cardId}-phrase`);
                      playSyllableWord(ladder.syllable);
                    }}
                    className={cn(
                      'flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-[20px] border px-2 text-center transition-transform duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:h-28 sm:w-28',
                      accentSoft
                    )}
                  >
                    <span className="font-display text-2xl font-extrabold text-foreground">
                      {ladder.syllable}
                    </span>
                    <span className="mt-1 line-clamp-2 text-[11px] font-bold leading-snug opacity-85">
                      {spellSyllable(ladder.syllable).displayText}
                    </span>
                  </button>
                )}

                <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playWoodTap(520);
                      setActiveStoneKey(`${cardId}-unit`);
                      playFocusAudio(ladder.targetToken, ladder.role);
                    }}
                    className={cn(
                      'tile-tactile inline-flex min-h-16 min-w-24 items-center justify-center gap-2.5 rounded-[20px] px-5 font-display text-4xl font-extrabold leading-[1.22] cursor-pointer sm:min-h-[72px] sm:text-5xl',
                      accentTile
                    )}
                    aria-label={`Nghe âm ${ladder.targetToken}`}
                  >
                    <span>{ladder.targetToken}</span>
                    <Volume2 className="h-5 w-5 shrink-0 opacity-80" />
                  </button>
                  <p className="font-display text-base font-bold text-muted-foreground sm:text-lg">
                    <HighlightFocusText text={ladder.phrase} focus={ladder.focusUnit} role={ladder.role} />
                  </p>
                </div>
              </div>

              {/* 3-Step Visual Zoom-In Stepping Stones: Phrase → Syllable → Focus Sound */}
              <div className="mt-4 grid grid-cols-[1fr_auto_1fr_auto_auto] items-center gap-1.5 rounded-[18px] bg-muted/55 p-2 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSpellingWord(ladder.syllable);
                    setActiveStoneKey(`${cardId}-phrase`);
                    playSyllableWord(ladder.syllable);
                  }}
                  className={cn(
                    'flex min-h-12 flex-col items-center justify-center rounded-xl bg-card px-2 py-1.5 text-center shadow-craft-sm transition-[transform,background-color,box-shadow] duration-150 ease-[var(--ease-ui)] hover:bg-honey-soft/60 enabled:active:scale-[0.96] cursor-pointer',
                    activeStoneKey === `${cardId}-phrase` && `ring-2 ${accentRing}`
                  )}
                >
                  <span className="font-display text-sm font-extrabold text-foreground sm:text-base">
                    <HighlightFocusText text={ladder.phrase} focus={ladder.focusUnit} role={ladder.role} />
                  </span>
                </button>

                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/65" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => {
                    setActiveSpellingWord(ladder.syllable);
                    setActiveStoneKey(`${cardId}-syllable`);
                    playSyllableWord(ladder.syllable);
                  }}
                  className={cn(
                    'flex min-h-12 flex-col items-center justify-center rounded-xl bg-card px-2 py-1.5 text-center shadow-craft-sm transition-[transform,background-color,box-shadow] duration-150 ease-[var(--ease-ui)] hover:bg-honey-soft/60 enabled:active:scale-[0.96] cursor-pointer',
                    activeStoneKey === `${cardId}-syllable` && `ring-2 ${accentRing}`
                  )}
                >
                  <span className="font-display text-lg font-extrabold text-foreground sm:text-xl">
                    <HighlightFocusText text={ladder.syllable} focus={ladder.focusUnit} role={ladder.role} />
                  </span>
                </button>

                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/65" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => {
                    setActiveStoneKey(`${cardId}-unit`);
                    playFocusAudio(ladder.targetToken, ladder.role);
                  }}
                  className={cn(
                    'flex min-h-12 min-w-14 items-center justify-center rounded-xl border px-3 py-1.5 font-display text-xl font-extrabold shadow-craft-sm transition-[transform,box-shadow] duration-150 ease-[var(--ease-ui)] enabled:active:scale-[0.96] cursor-pointer sm:min-w-16 sm:text-2xl',
                    accentSoft,
                    activeStoneKey === `${cardId}-unit` && `ring-2 ${accentRing}`
                  )}
                >
                  {ladder.focusUnit}
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Application Words Strip */}
      {applicationWords.length > 0 ? (
        <Card className="rounded-[24px] border border-border/70 p-4 shadow-craft-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              Chạm để nghe đánh vần:
            </span>
            {activeSpelling ? (
              <span className="rounded-full bg-ocean-soft px-3 py-1 font-display text-xs font-bold text-ocean-ink">
                {activeSpelling.raw}: {activeSpelling.displayText}
              </span>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {applicationWords.map((word) => {
              const firstSyllable = word.trim().split(/\s+/)[0] ?? word;
              const isSelected = activeSpellingWord === word || activeSpellingWord === firstSyllable;
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => {
                    const target = word.includes(' ') ? firstSyllable : word;
                    setActiveSpellingWord(target);
                    playSyllableWord(target);
                  }}
                  className={cn(
                    'tile-tactile inline-flex min-h-12 items-center gap-2 rounded-2xl px-4 py-2 font-display text-lg font-bold cursor-pointer',
                    isSelected ? 'tile-honey-solid' : 'tile-honey'
                  )}
                >
                  <Volume2 className="h-4 w-4 opacity-80" />
                  <span>{word}</span>
                </button>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* Optional Highlighted Poem Excerpt */}
      {poemExcerpt ? (
        <Card className="rounded-[24px] border border-jade/30 bg-jade-soft/45 p-5 shadow-craft-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge variant="jade">Khổ thơ luyện đọc</Badge>
              <h3 className="mt-1.5 font-display text-lg font-extrabold text-foreground">
                {poemExcerpt.title}
              </h3>
            </div>
            {poemExcerpt.audioKey ? (
              <Button
                type="button"
                variant="honey"
                size="default"
                onClick={() =>
                  void audioEngine.playClipOrSpeak(poemExcerpt.audioKey!, poemExcerpt.lines.join(' '))
                }
              >
                <Volume2 className="h-4 w-4" />
                <span>Nghe cô đọc thơ</span>
              </Button>
            ) : null}
          </div>

          <div className="mt-3.5 space-y-1 rounded-2xl bg-card/90 p-4 font-display text-lg font-bold leading-relaxed text-foreground sm:text-xl">
            {poemExcerpt.lines.map((line, lineIdx) => {
              const tokens = tokenizeVietnameseLine(line, poemExcerpt.targetRimes);
              return (
                <p key={lineIdx} className="flex flex-wrap items-center gap-y-1">
                  {tokens.map((tok, tokIdx) => {
                    if (tok.kind === 'punct') return null;
                    const nextTok = tokens[tokIdx + 1];
                    const trailingPunct = nextTok?.kind === 'punct' ? nextTok.text.trim() : '';
                    return (
                      <span key={tokIdx} className="mr-1 inline-flex items-baseline whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            if (!tok.cleanWord) return;
                            setActiveSpellingWord(tok.cleanWord);
                            playSyllableWord(tok.cleanWord);
                          }}
                          className={cn(
                            'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-2 py-1 transition-[background-color,transform] duration-150 ease-[var(--ease-ui)] hover:bg-honey-soft enabled:active:scale-[0.96] cursor-pointer',
                            tok.matchedRime ? 'bg-coral-soft/85 text-coral-ink font-extrabold' : 'text-foreground'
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
        </Card>
      ) : null}
    </div>
  );
}
