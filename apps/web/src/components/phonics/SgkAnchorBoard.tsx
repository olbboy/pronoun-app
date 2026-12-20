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
import { BookOpen, PencilLine, Puzzle, Volume2 } from 'lucide-react';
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

function HighlightFocusText({ text, focus, role }: { text: string; focus: string; role: AnchorLadder['role'] }) {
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
 * Deep UI Module: Authentic SGK Tiếng Việt 1 (1990 & 1996 #p=19) Open-Page Anchor Board.
 * Presents the iconic visual word-to-phoneme decomposition ladder (`cánh diều → diều → iêu`),
 * classic 3-symbol pedagogy legend (`Em đọc · Em ghép · Em viết`), clickable application words,
 * and optional highlighted poetry excerpt.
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
  const activeSpelling = activeSpellingWord ? spellSyllable(activeSpellingWord) : null;

  return (
    <div className="space-y-4">
      {/* Classic SGK 1990/1996 Header + 3 Pedagogical Symbols Legend */}
      <div className="flex flex-col items-center justify-between gap-2.5 text-center sm:flex-row sm:text-left">
        <div>
          <Badge variant="jade">{sgkBadge}</Badge>
          {!compact ? (
            <h2 className="mt-2 font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              Mở trang sách: {title}
            </h2>
          ) : null}
        </div>

        <div
          aria-label="Ký hiệu học tập SGK"
          className="inline-flex shrink-0 flex-nowrap items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-border/70 bg-card px-3.5 py-2 text-xs font-bold text-muted-foreground shadow-craft-sm"
        >
          <span className="inline-flex items-center gap-1 text-coral-ink">
            <BookOpen className="h-3.5 w-3.5" /> Em đọc
          </span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="inline-flex items-center gap-1 text-ocean-ink">
            <Puzzle className="h-3.5 w-3.5" /> Em ghép
          </span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="inline-flex items-center gap-1 text-bamboo-ink">
            <PencilLine className="h-3.5 w-3.5" /> Em viết
          </span>
        </div>
      </div>

      {/* Twin or Single Decomposition Ladder Card (Direct homage to Tập 1 p.6–87 & Tập 2 #p=19) */}
      <div
        className={cn(
          'grid gap-4',
          ladders.length >= 2 ? 'md:grid-cols-2' : 'mx-auto max-w-md grid-cols-1'
        )}
      >
        {ladders.map((ladder) => {
          const isConsonant = ladder.role === 'consonant' || ladder.role === 'digraph';
          const accentText = isConsonant ? 'text-ocean' : 'text-coral';
          const accentTile = isConsonant ? 'tile-ocean' : 'tile-coral';

          return (
            <Card
              key={`${ladder.targetToken}-${ladder.syllable}`}
              className="relative overflow-hidden border border-border/80 bg-card p-5 shadow-craft-md"
            >
              {/* Top giant target phoneme token + illustration or phonetic gloss for symmetric height */}
              <div className="flex min-h-20 items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playWoodTap(520);
                    playFocusAudio(ladder.targetToken, ladder.role);
                  }}
                  className={cn(
                    'tile-tactile inline-flex min-h-16 min-w-24 shrink-0 items-center justify-center gap-2 rounded-2xl px-4 font-display text-4xl font-extrabold leading-[1.24] cursor-pointer',
                    accentTile
                  )}
                  aria-label={`Nghe âm ${ladder.targetToken}`}
                >
                  <span>{ladder.targetToken}</span>
                  <Volume2 className="h-5 w-5 shrink-0 opacity-80" />
                </button>

                {ladder.illustrationKey ? (
                  <IllustrationFrame
                    illustrationKey={ladder.illustrationKey}
                    alt={ladder.phrase}
                    priority
                    className="h-20 w-20 shrink-0 rounded-2xl"
                  />
                ) : (
                  <div className="rounded-2xl border border-border/70 bg-muted/55 px-3 py-2 text-right">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Đánh vần mẫu
                    </span>
                    <span className="mt-0.5 block font-display text-xs font-extrabold text-ocean-ink">
                      {spellSyllable(ladder.syllable).displayText}
                    </span>
                  </div>
                )}
              </div>

              {/* 3-Rung Visual Decomposition Ladder: Phrase -> Syllable -> Focus Unit */}
              <div className="mt-4 divide-y divide-border/60 rounded-2xl border border-border/70 bg-background/75">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSpellingWord(ladder.syllable);
                    playSyllableWord(ladder.syllable);
                  }}
                  className="flex min-h-12 w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-muted/70 cursor-pointer"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Từ khóa
                  </span>
                  <span className="font-display text-xl font-bold text-foreground">
                    <HighlightFocusText text={ladder.phrase} focus={ladder.focusUnit} role={ladder.role} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSpellingWord(ladder.syllable);
                    playSyllableWord(ladder.syllable);
                  }}
                  className="flex min-h-12 w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-muted/70 cursor-pointer"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Tiếng
                  </span>
                  <span className="font-display text-2xl font-extrabold text-foreground">
                    <HighlightFocusText text={ladder.syllable} focus={ladder.focusUnit} role={ladder.role} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => playFocusAudio(ladder.targetToken, ladder.role)}
                  className="flex min-h-12 w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-muted/70 cursor-pointer"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Âm / Vần mới
                  </span>
                  <span className={cn('font-display text-2xl font-extrabold', accentText)}>
                    {ladder.focusUnit}
                  </span>
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Application Words Strip (Từ ứng dụng) */}
      {applicationWords.length > 0 ? (
        <Card className="border border-border/70 p-4 shadow-craft-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Chạm tiếng để nghe đánh vần mẫu:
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
              const isSelected = activeSpellingWord === word;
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
                    'tile-tactile inline-flex min-h-11 items-center gap-2 rounded-2xl px-4 py-2 font-display text-lg font-bold cursor-pointer',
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

      {/* Optional Highlighted Poem Excerpt (e.g. Bài 96 #p=19 "Em yêu cô giáo" or Bài 53 "Hè về") */}
      {poemExcerpt ? (
        <Card className="border border-jade/30 bg-jade-soft/45 p-5 shadow-craft-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Badge variant="jade">Khổ thơ ứng dụng SGK</Badge>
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
                            'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-2 py-1 transition-colors hover:bg-honey-soft cursor-pointer',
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
