import { LetterTracingCanvas } from '@/components/games/LetterTracingCanvas';
import { getBuddyMeta } from '@/components/phonics/IllustrationCard';
import { InteractiveReadingCard } from '@/components/phonics/InteractiveReadingCard';
import { getLivingLessonPage } from '@/data/livingLessonAtlas';
import { PhonemeTile } from '@/components/phonics/PhonemeTile';
import { SgkAnchorBoard } from '@/components/phonics/SgkAnchorBoard';
import { SynthesisMatrixBoard } from '@/components/phonics/SynthesisMatrixBoard';
import { ToneContourChip } from '@/components/phonics/ToneContourChip';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { audioEngine } from '@/lib/audio-engine';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import {
  applyToneToSyllable,
  blendSyllable,
  DIGRAPH_CATALOG,
  findLessonById,
  findSgkLessonById,
  findSgkLessonByNumber,
  findWordItem,
  generateLessonExercises,
  getRimeAudioKey,
  getSpellAudioKeyForWord,
  LETTER_CATALOG,
  spellRime,
  TONE_CATALOG,
  type AgeBand,
  type ExerciseItem,
  type ToneId,
} from '@vanvui/phonics-engine';
import type { MasteryRecord } from '@vanvui/shared-contracts';
import { ArrowRight, CheckCircle2, Sparkles, Star, Volume2, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

const LivingBookPageStage = lazy(() =>
  import('@/components/three/LivingBookPageStage').then((m) => ({ default: m.LivingBookPageStage }))
);

type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'correct'; message: string }
  | { kind: 'hint'; message: string };

export function LessonPage() {
  const { lessonId = 'stage-1-1' } = useParams();
  const navigate = useNavigate();
  const { state, recordLessonCompleted } = useAppStore();

  const ageBand: AgeBand =
    (state.profile?.ageYears ?? 4) <= 4 ? '3-4' : state.profile?.ageYears === 5 ? '4-5' : '5-6';

  const lesson = useMemo(() => findLessonById(lessonId) ?? findLessonById('stage-1-1')!, [lessonId]);
  const exercises = useMemo(() => generateLessonExercises(lesson.id, ageBand), [lesson.id, ageBand]);
  const buddy = getBuddyMeta(state.profile?.avatarId);

  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [mistakes, setMistakes] = useState(0);
  const [finished, setFinished] = useState(false);
  const [wiggleKey, setWiggleKey] = useState<string | null>(null);
  const startedAtRef = useRef(Date.now());
  const practicedRef = useRef<Array<{ key: string; type: MasteryRecord['itemType']; correct: boolean }>>([]);

  // Local state for Blend Build exercise
  const [pickOnset, setPickOnset] = useState<string | null>(null);
  const [pickRime, setPickRime] = useState<string | null>(null);
  const [pickTone, setPickTone] = useState<ToneId>('ngang');
  const [traceDone, setTraceDone] = useState(false);
  const [matrixExplored, setMatrixExplored] = useState(0);
  const [readingCompleted, setReadingCompleted] = useState(false);

  const current: ExerciseItem | undefined = exercises[index];

  useEffect(() => {
    setIndex(0);
    setFeedback({ kind: 'idle' });
    setMistakes(0);
    setFinished(false);
    startedAtRef.current = Date.now();
    practicedRef.current = [];
  }, [lesson.id]);

  // Reset per-exercise state when advancing & gently auto-read listen/tone prompts for 3-4yo kids
  useEffect(() => {
    setFeedback({ kind: 'idle' });
    setPickOnset(null);
    setPickRime(null);
    setPickTone('ngang');
    setTraceDone(false);
    setMatrixExplored(0);
    setReadingCompleted(false);

    if (finished || !current) return;
    if (current.kind === 'listen_pick' || current.kind === 'tone_match') {
      const timer = window.setTimeout(() => {
        if (current.kind === 'listen_pick') {
          void audioEngine.playClipOrSpeak(current.targetAudioKey, current.spokenPrompt);
        } else {
          const item = findWordItem(current.targetWord);
          void audioEngine.playClipOrSpeak(item ? `words/${item.slug}` : null, current.targetWord);
        }
      }, 300);
      return () => {
        window.clearTimeout(timer);
        audioEngine.stopAll();
      };
    }
    return () => {
      audioEngine.stopAll();
    };
  }, [index, lesson.id, finished, current]);

  function speakCurrentPrompt() {
    if (!current) return;
    if (current.kind === 'listen_pick') {
      void audioEngine.playClipOrSpeak(current.targetAudioKey, current.spokenPrompt);
    } else if (current.kind === 'blend_build') {
      void audioEngine.playClipOrSpeak(getSpellAudioKeyForWord(current.targetWord), current.spelling.ttsText);
    } else if (current.kind === 'tone_match') {
      const item = findWordItem(current.targetWord);
      void audioEngine.playClipOrSpeak(item ? `words/${item.slug}` : null, current.targetWord);
    } else if (current.kind === 'trace_letter') {
      void audioEngine.playClipOrSpeak(`letters/${current.letter.id}`, current.letter.isolatedSpeech);
    } else if (current.kind === 'word_story') {
      void audioEngine.playClipOrSpeak(`spell/${current.wordItem.slug}`, current.spelling.ttsText);
    }
  }

  function speakOnsetTile(onset: string) {
    const digraph = DIGRAPH_CATALOG.find((d) => d.digraph === onset);
    if (digraph) {
      void audioEngine.playClipOrSpeak(`digraphs/${digraph.id}`, digraph.isolatedSpeech);
      return;
    }
    const letter = LETTER_CATALOG.find((l) => l.letter === onset);
    if (letter) {
      void audioEngine.playClipOrSpeak(`letters/${letter.id}`, letter.isolatedSpeech);
      return;
    }
    audioEngine.playWoodTap(430);
  }

  function triggerCorrect(message: string, itemKey: string, itemType: MasteryRecord['itemType']) {
    audioEngine.playCelebrationChime();
    void audioEngine.playPraise('correct', { delayMs: 320 });
    practicedRef.current.push({ key: itemKey, type: itemType, correct: true });
    setFeedback({ kind: 'correct', message });
  }

  function triggerHint(message: string, itemKey: string, itemType: MasteryRecord['itemType'], badKey: string) {
    setMistakes((m) => m + 1);
    setWiggleKey(badKey);
    window.setTimeout(() => setWiggleKey(null), 320);
    audioEngine.playGentleBoing();
    void audioEngine.playPraise('retry', { delayMs: 260 });
    practicedRef.current.push({ key: itemKey, type: itemType, correct: false });
    setFeedback({ kind: 'hint', message });
  }

  function handleCheckBlend() {
    if (!current || current.kind !== 'blend_build') return;
    const toneToUse = current.requireTone ? pickTone : 'ngang';
    const blended = blendSyllable(pickOnset, pickRime ?? '', toneToUse);
    if (blended.valid && blended.word === current.targetWord) {
      triggerCorrect(
        `Tuyệt vời! Bé đã ghép đúng tiếng "${current.targetWord}" (${current.spelling.displayText})!`,
        current.targetWord,
        'word'
      );
    } else {
      triggerHint(
        `Gần đúng rồi! Tiếng "${current.targetWord}" gồm âm đầu "${current.spelling.onset ?? ''}" và vần "${current.spelling.rime}" nhé.`,
        current.targetWord,
        'word',
        'blend-check'
      );
    }
  }

  async function handleNext() {
    if (index + 1 < exercises.length) {
      setIndex((i) => i + 1);
      return;
    }

    const durationSec = Math.max(15, Math.round((Date.now() - startedAtRef.current) / 1000));
    const accuracyPct = Math.max(60, Math.round(((exercises.length - Math.min(mistakes, 3)) / exercises.length) * 100));
    const starsEarned = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

    setFinished(true);
    audioEngine.playCelebrationChime();
    void audioEngine.playPraise('finish', { delayMs: 360 });

    await recordLessonCompleted({
      lessonId: lesson.id,
      starsEarned,
      accuracyPct,
      durationSec,
      practicedItems: practicedRef.current,
      wordsPracticed: lesson.targetWords,
    });
  }

  if (finished) {
    const starsEarned = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background bg-paper-dots pb-[max(2.5rem,var(--sab))] pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] pt-[max(2.5rem,var(--sat))] short:py-[max(1rem,var(--sab))]">
        <Card className="w-full max-w-lg p-7 text-center sm:p-10">
          <img
            src={buddy.image}
            alt={buddy.name}
            className="mx-auto h-28 w-28 rounded-3xl object-cover shadow-craft-md outline outline-1 -outline-offset-1 outline-black/10"
          />
          <Badge variant="bamboo" className="mt-5">
            Hoàn thành bài học!
          </Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-foreground sm:text-4xl">
            Bé {state.profile?.displayName ?? 'yêu'} giỏi quá!
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Bé vừa chinh phục <strong className="text-foreground">{lesson.title}</strong> ({lesson.targetWords.join(' · ')}).
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={cn(
                  'flex h-16 w-16 items-center justify-center rounded-2xl',
                  n <= starsEarned ? 'bg-honey-soft text-honey' : 'bg-muted text-border'
                )}
              >
                <Star className={cn('h-9 w-9', n <= starsEarned && 'fill-current')} />
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-muted/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Sao thưởng</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-honey-ink">
                +{starsEarned} sao
              </p>
            </div>
            <div className="rounded-2xl bg-muted/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Từ đã đánh vần</p>
              <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-bamboo-ink">
                {lesson.targetWords.length} tiếng
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            {(() => {
              const sgkCur = findSgkLessonById(lesson.id);
              const sgkNext = sgkCur ? findSgkLessonByNumber(sgkCur.lessonNumber + 1) : undefined;
              return sgkNext ? (
                <Button asChild variant="bamboo" size="lg" className="flex-1">
                  <Link to={`/bai-hoc/${sgkNext.id}`}>
                    <span>Sang Bài {sgkNext.lessonNumber}</span>
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="bamboo" size="lg" className="flex-1">
                  <Link to="/hoc">
                    <span>Về Lộ trình học</span>
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </Button>
              );
            })()}
            <Button asChild variant="outline" size="lg">
              <Link to="/hoc">Danh sách bài học</Link>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      {/* Single-Question Header: X exit + Segmented Progress */}
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/94 pt-(--sat) backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 pl-[max(1rem,var(--sal),var(--wc-left))] pr-[max(1rem,var(--sar))] sm:pl-[max(1.5rem,var(--sal),var(--wc-left))] sm:pr-[max(1.5rem,var(--sar))] short:h-13">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate('/hoc')}
            aria-label="Thoát bài học"
          >
            <X className="h-5 w-5" />
          </Button>

          <div className="flex-1">
            <Progress
              value={Math.max(
                10,
                ((index + (feedback.kind === 'correct' ? 1 : 0)) / exercises.length) * 100
              )}
            />
          </div>

          <span className="font-display text-sm font-bold tabular-nums text-muted-foreground">
            {index + 1}/{exercises.length}
          </span>
        </div>
      </header>

      {/* Main Single-Focus Exercise Viewport */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center pb-36 pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] pt-6 sm:pl-[max(1.5rem,var(--sal))] sm:pr-[max(1.5rem,var(--sar))] short:max-w-5xl short:pt-4 roomy:[zoom:1.15]">
        {current?.kind === 'sgk_anchor' ? (
          <div className="space-y-6">
            <SgkAnchorBoard
              title={current.title}
              sgkBadge={current.sgkBadge}
              ladders={current.ladders}
              applicationWords={current.applicationWords}
              poemExcerpt={current.poemExcerpt}
            />

            <div className="flex flex-col items-center justify-center gap-2 pt-2">
              <Button
                type="button"
                variant="bamboo"
                size="kid"
                onClick={() => {
                  audioEngine.playSparklePop();
                  void handleNext();
                }}
              >
                <span>Bắt đầu luyện tập ngay</span>
                <ArrowRight className="h-5 w-5" />
              </Button>
              <p className="text-xs font-semibold text-muted-foreground">
                Bé có thể chạm từng nấc chữ ở trên để nghe cô đọc trước khi chơi nhé!
              </p>
            </div>
          </div>
        ) : current?.kind === 'matrix_review' ? (
          <div className="space-y-6">
            <div className="text-center">
              <Badge variant="ocean">Bảng Ghép Vần</Badge>
              <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                Bé chạm {current.minExplorations} ô chữ trong bảng để nghe ghép tiếng nhé!
              </h1>
            </div>

            <SynthesisMatrixBoard
              matrix={current.matrix}
              minExplorations={current.minExplorations}
              onExploreCell={(_, count) => {
                setMatrixExplored(count);
                if (count >= current.minExplorations && feedback.kind !== 'correct') {
                  triggerCorrect(
                    'Bé ôn tập bảng ghép âm rất chăm chỉ! Cùng sang thử thách tiếp theo nào!',
                    lesson.id,
                    'word'
                  );
                }
              }}
            />

            {/* Kept in the layout after the last cell: the board must not jump while it is being tapped. */}
            <div className="text-center">
              <button
                type="button"
                disabled={matrixExplored >= current.minExplorations || feedback.kind === 'correct'}
                onClick={() => void handleNext()}
                className="min-h-11 text-sm font-bold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline cursor-pointer disabled:invisible"
              >
                Chuyển sang câu luyện tập tiếp theo →
              </button>
            </div>
          </div>
        ) : current?.kind === 'poem_reading' ? (
          <div className="space-y-6">
            <InteractiveReadingCard
              passage={current.passage}
              onCompleteActivity={() => {
                if (!readingCompleted) {
                  setReadingCompleted(true);
                  triggerCorrect(
                    `Tuyệt vời! Bé vừa đọc và khám phá xong bài "${current.passage.title}"!`,
                    current.passage.id,
                    'word'
                  );
                }
              }}
            />

            {!readingCompleted && feedback.kind !== 'correct' ? (
              <div className="flex justify-center pt-1">
                <Button
                  type="button"
                  variant="bamboo"
                  size="lg"
                  onClick={() => {
                    setReadingCompleted(true);
                    void handleNext();
                  }}
                >
                  <span>Đọc xong rồi · Sang bài ghép tiếng</span>
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            ) : null}
          </div>
        ) : current?.kind === 'listen_pick' ? (
          <div className="space-y-7 text-center">
            <div className="flex flex-col items-center gap-3">
              <img
                src={buddy.image}
                alt={buddy.name}
                className="h-20 w-20 rounded-3xl object-cover shadow-craft-sm outline outline-1 -outline-offset-1 outline-black/10"
              />
              <Badge variant="ocean">Bước 1 · Nghe & Chọn</Badge>
              {/* Câu đề của lõi gọi tên đáp án; in ra thì bài nghe thành bài nhìn chữ cho giống. */}
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Bé nghe rồi chạm vào ô đúng nhé!</h1>
              <Button
                type="button"
                variant="honey"
                size="lg"
                onClick={speakCurrentPrompt}
                className="mt-2 min-h-16 rounded-3xl px-8"
              >
                <Volume2 className="h-6 w-6" />
                <span>Nghe giọng đọc</span>
              </Button>
            </div>

            <div className="mx-auto grid max-w-xl grid-cols-3 gap-3.5 sm:gap-5">
              {current.options.map((opt) => (
                <PhonemeTile
                  key={opt.value}
                  label={opt.label}
                  sublabel={state.settings.showPhoneticHints ? opt.hint : undefined}
                  roleType={opt.role}
                  size="xl"
                  selected={feedback.kind === 'correct' && opt.value === current.targetValue}
                  className={cn(
                    wiggleKey === opt.value && 'animate-wiggle',
                    /* The right answer stays lit while the other choices step back. */
                    opt.value === current.targetValue && 'disabled:opacity-100'
                  )}
                  disabled={feedback.kind === 'correct'}
                  onClick={() => {
                    if (opt.value === current.targetValue) {
                      triggerCorrect(`Đúng rồi! Đây là "${opt.label}" (${opt.hint ?? ''})!`, opt.value, 'letter');
                    } else {
                      triggerHint(
                        `Đó là "${opt.label}" rồi. Bé bấm loa nghe lại và tìm đúng ô nhé!`,
                        current.targetValue,
                        'letter',
                        opt.value
                      );
                    }
                  }}
                />
              ))}
            </div>
          </div>
        ) : current?.kind === 'blend_build' ? (
          <div className="space-y-6">
            <div className="text-center">
              <Badge variant="default">Bước 2 · Ghép Tiếng</Badge>
              <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                Bé hãy ghép tiếng <span className="text-coral">“{current.targetWord}”</span> nhé!
              </h1>
              <div className="mt-3 flex justify-center">
                <Button type="button" variant="outline" size="sm" onClick={speakCurrentPrompt}>
                  <Volume2 className="h-4 w-4 text-coral" />
                  <span>Nghe đánh vần mẫu</span>
                </Button>
              </div>
            </div>

            {/* Target Blending Rail */}
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="flex min-h-16 min-w-16 items-center justify-center rounded-2xl border-2 border-dashed border-ocean/40 bg-ocean-soft/60 px-4 font-display text-3xl font-extrabold text-ocean-ink">
                  {pickOnset ?? '?'}
                </div>
                <span className="font-display text-2xl font-bold text-muted-foreground">+</span>
                <div className="flex min-h-16 min-w-16 items-center justify-center rounded-2xl border-2 border-dashed border-coral/40 bg-coral-soft/60 px-4 font-display text-3xl font-extrabold text-coral-ink">
                  {pickRime ?? '?'}
                </div>
                {current.requireTone ? (
                  <>
                    <span className="font-display text-2xl font-bold text-muted-foreground">+</span>
                    <div className="flex min-h-16 min-w-20 items-center justify-center rounded-2xl border-2 border-dashed border-honey/55 bg-honey-soft/70 px-3 font-display text-base font-extrabold text-honey-ink">
                      {TONE_CATALOG.find((t) => t.id === pickTone)?.shortName}
                    </div>
                  </>
                ) : null}
              </div>
            </Card>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-card p-4 shadow-craft-sm">
                <p className="mb-2.5 font-display text-xs font-bold uppercase tracking-wider text-ocean-ink">
                  Chọn Âm đầu
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {current.onsetOptions.map((o) => (
                    <PhonemeTile
                      key={o}
                      label={o}
                      roleType={o.length > 1 ? 'digraph' : 'consonant'}
                      size="lg"
                      selected={pickOnset === o}
                      onClick={() => {
                        setPickOnset(o);
                        speakOnsetTile(o);
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-card p-4 shadow-craft-sm">
                <p className="mb-2.5 font-display text-xs font-bold uppercase tracking-wider text-coral-ink">
                  Chọn Vần
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {current.rimeOptions.map((r) => (
                    <PhonemeTile
                      key={r}
                      label={r}
                      roleType="vowel"
                      size="lg"
                      selected={pickRime === r}
                      onClick={() => {
                        setPickRime(r);
                        void audioEngine.playClipOrSpeak(getRimeAudioKey(r), spellRime(r).ttsText);
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {current.requireTone ? (
              <div className="rounded-2xl bg-card p-4 shadow-craft-sm">
                <p className="mb-2.5 font-display text-xs font-bold uppercase tracking-wider text-honey-ink">
                  Chọn Thanh điệu
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {current.toneOptions.map((tid) => {
                    const t = TONE_CATALOG.find((item) => item.id === tid)!;
                    return (
                      <ToneContourChip
                        key={tid}
                        tone={t}
                        compact
                        selected={pickTone === tid}
                        onClick={() => {
                          audioEngine.playToneContour(tid);
                          setPickTone(tid);
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Hidden, not removed, once the syllable is right: the blocks must not jump at the moment of success. */}
            <div className={cn('flex justify-center', feedback.kind === 'correct' && 'invisible')}>
              <Button
                type="button"
                size="kid"
                variant="default"
                disabled={!pickOnset || !pickRime || feedback.kind === 'correct'}
                onClick={handleCheckBlend}
                className={cn(wiggleKey === 'blend-check' && 'animate-wiggle')}
              >
                <Sparkles className="h-5 w-5" />
                <span>Kiểm tra tiếng vừa ghép</span>
              </Button>
            </div>
          </div>
        ) : current?.kind === 'tone_match' ? (
          <div className="space-y-7 text-center">
            <div>
              <Badge variant="honey">Bước 3 · Dấu Thanh Kỳ Diệu</Badge>
              <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                Tiếng <span className="text-coral">“{current.targetWord}”</span> mang dấu thanh nào nhỉ?
              </h1>
              <div className="mt-4 flex justify-center">
                <Button type="button" variant="honey" size="lg" onClick={speakCurrentPrompt}>
                  <Volume2 className="h-5 w-5" />
                  <span>Nghe tiếng “{current.targetWord}”</span>
                </Button>
              </div>
            </div>

            <div className="mx-auto grid max-w-xl grid-cols-2 gap-3.5 sm:grid-cols-3">
              {current.toneChoices.map((tid) => {
                const t = TONE_CATALOG.find((item) => item.id === tid)!;
                const preview = applyToneToSyllable(current.baseWord, tid);
                return (
                  <ToneContourChip
                    key={tid}
                    tone={t}
                    exampleOverride={preview}
                    selected={feedback.kind === 'correct' && tid === current.targetTone}
                    onClick={() => {
                      audioEngine.playToneContour(tid);
                      if (tid === current.targetTone) {
                        triggerCorrect(
                          `Chính xác! Tiếng "${current.targetWord}" mang ${t.name.toLowerCase()} (${t.metaphor.toLowerCase()}).`,
                          tid,
                          'tone'
                        );
                      } else {
                        triggerHint(
                          `Ô vừa rồi là "${preview}" (${t.name.toLowerCase()}). Bé nghe lại tiếng "${current.targetWord}" nhé!`,
                          current.targetTone,
                          'tone',
                          tid
                        );
                      }
                    }}
                  />
                );
              })}
            </div>
          </div>
        ) : current?.kind === 'trace_letter' ? (
          <div className="space-y-6 text-center">
            <div>
              <Badge variant="bamboo">Bước 4 · Tập Tô Nét Đơn</Badge>
              <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                Bé dùng ngón tay tô theo chấm xanh tạo {current.letter.isolatedSpeech} nhé!
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Ví dụ: <strong className="text-foreground">{current.letter.exampleWord}</strong> — {current.letter.exampleGloss}
              </p>
            </div>

            <LetterTracingCanvas
              letter={current.letter}
              onComplete={() => {
                setTraceDone(true);
                triggerCorrect(
                  `Nét chữ "${current.letter.letter}" của bé tròn trịa quá!`,
                  current.letter.letter,
                  'letter'
                );
              }}
            />

            {/* Stays in the layout once the letter is traced: taking it out would re-centre the
                screen and slide the canvas away from under the finger that is still drawing. */}
            <button
              type="button"
              disabled={traceDone || feedback.kind === 'correct'}
              onClick={() => {
                setTraceDone(true);
                triggerCorrect(
                  `Bé đã làm quen nét chữ "${current.letter.letter}" xong rồi!`,
                  current.letter.letter,
                  'letter'
                );
              }}
              className="min-h-11 text-sm font-bold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline cursor-pointer disabled:invisible"
            >
              Bé 3 tuổi có thể bỏ qua bước tô nét để sang truyện tranh →
            </button>
          </div>
        ) : current?.kind === 'word_story' ? (
          <div className="space-y-6 text-center">
            <Badge variant="plum">Bước 5 · Tranh Từ Vựng Sống Động</Badge>

            <Card className="mx-auto max-w-2xl overflow-hidden p-4 sm:p-6">
              <Suspense
                fallback={
                  <div className="aspect-[16/9] w-full animate-pulse rounded-[1.75rem] bg-muted/80" />
                }
              >
                <LivingBookPageStage
                  page={getLivingLessonPage(current.wordItem, lesson.title)}
                  onSelectWord={() => speakCurrentPrompt()}
                />
              </Suspense>

              <h1 className="mt-5 font-display text-5xl font-extrabold text-coral">
                {current.wordItem.word}
              </h1>
              <p className="mt-2 font-display text-base font-bold text-ocean-ink">
                {current.spelling.displayText}
              </p>
              <p className="mt-3 text-base text-foreground">{current.wordItem.sentence}</p>

              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button type="button" variant="honey" size="lg" onClick={speakCurrentPrompt}>
                  <Volume2 className="h-5 w-5" />
                  <span>Nghe đánh vần</span>
                </Button>
                <Button
                  type="button"
                  variant="bamboo"
                  size="lg"
                  onClick={() => {
                    practicedRef.current.push({
                      key: current.wordItem.word,
                      type: 'word',
                      correct: true,
                    });
                    void handleNext();
                  }}
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Hoàn thành bài học</span>
                </Button>
              </div>
            </Card>
          </div>
        ) : null}
      </main>

      {/* Mobbin Duolingo Slide-Up Bottom Feedback Banner (Zero disruptive popups!) */}
      {feedback.kind !== 'idle' ? (
        <div
          role="status"
          className={cn(
            'fixed inset-x-0 bottom-0 z-30 border-t-2 py-4 pb-[max(1rem,var(--sab))] pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))] shadow-craft-lg transition-transform duration-200 short:py-2.5',
            feedback.kind === 'correct'
              ? 'border-bamboo/35 bg-bamboo-soft text-bamboo-ink'
              : 'border-honey/45 bg-honey-soft text-honey-ink'
          )}
        >
          <div className="mx-auto flex max-w-3xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              {feedback.kind === 'correct' ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-bamboo" />
              ) : (
                <Sparkles className="mt-0.5 h-6 w-6 shrink-0 text-coral" />
              )}
              <div>
                <p className="font-display text-lg font-extrabold text-foreground">
                  {feedback.kind === 'correct' ? 'Giỏi quá bé ơi!' : 'Thử thêm lần nữa nhé!'}
                </p>
                <p className="text-sm font-semibold">{feedback.message}</p>
              </div>
            </div>

            {feedback.kind === 'correct' ? (
              <Button type="button" variant="bamboo" size="lg" className="w-full sm:w-auto" onClick={() => void handleNext()}>
                <span>Tiếp tục</span>
                <ArrowRight className="h-5 w-5" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="default"
                className="w-full sm:w-auto"
                onClick={speakCurrentPrompt}
              >
                <Volume2 className="h-4 w-4" />
                <span>Nghe lại</span>
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
