import { DIGRAPH_CATALOG, LETTER_CATALOG } from './alphabet.ts';
import { findLessonById, findWordItem, WORD_BANK } from './curriculum.ts';
import { spellSyllable } from './speller.ts';
import { TONE_ORDER } from './tones.ts';
import type { AgeBand, ExerciseItem, MasteryState, ToneId } from './types.ts';

const LEITNER_INTERVAL_HOURS: Record<MasteryState['box'], number> = {
  1: 4,
  2: 24,
  3: 72,
  4: 168,
  5: 336,
};

export function computeNextMastery(
  current: MasteryState | undefined,
  itemKey: string,
  itemType: MasteryState['itemType'],
  correct: boolean,
  nowIso: string = new Date().toISOString()
): MasteryState {
  const prevBox = current?.box ?? 1;
  const nextBox = (correct ? Math.min(5, prevBox + 1) : Math.max(1, prevBox - 1)) as MasteryState['box'];
  const intervalMs = LEITNER_INTERVAL_HOURS[nextBox] * 60 * 60 * 1000;
  const nextReviewAt = new Date(Date.parse(nowIso) + intervalMs).toISOString();

  return {
    itemKey,
    itemType,
    box: nextBox,
    correctCount: (current?.correctCount ?? 0) + (correct ? 1 : 0),
    attemptCount: (current?.attemptCount ?? 0) + 1,
    nextReviewAt,
    updatedAt: nowIso,
  };
}

function uniquePick<T>(primary: T, pool: readonly T[], count: number): T[] {
  const result: T[] = [primary];
  for (const item of pool) {
    if (result.length >= count) break;
    if (!result.includes(item)) {
      result.push(item);
    }
  }
  return result;
}

export function generateLessonExercises(lessonId: string, ageBand: AgeBand = '4-5'): ExerciseItem[] {
  const lesson = findLessonById(lessonId);
  if (!lesson) return [];

  const exercises: ExerciseItem[] = [];
  const primaryWord = lesson.targetWords[0] ?? 'ba';
  const secondaryWord = lesson.targetWords[1] ?? primaryWord;
  const storyWord = lesson.targetWords[lesson.targetWords.length - 1] ?? primaryWord;

  // 1. Listen & Pick phoneme/word
  const firstFocus = lesson.focusPhonemes[0] ?? 'a';
  const matchedLetter = LETTER_CATALOG.find((l) => l.letter === firstFocus);
  const matchedDigraph = DIGRAPH_CATALOG.find((d) => d.digraph === firstFocus);

  if (matchedLetter) {
    const distractors = LETTER_CATALOG.filter((l) => l.letter !== matchedLetter.letter).slice(0, 6);
    const picked = uniquePick(matchedLetter, distractors, 3);
    exercises.push({
      id: `${lesson.id}-listen`,
      kind: 'listen_pick',
      promptText: `Bé hãy chạm vào ${matchedLetter.isolatedSpeech} nhé!`,
      spokenPrompt: matchedLetter.isolatedSpeech,
      targetAudioKey: `letters/${matchedLetter.id}`,
      targetValue: matchedLetter.letter,
      options: picked.map((l) => ({
        value: l.letter,
        label: l.letter,
        role: l.role,
        hint: l.phoneme,
      })),
    });
  } else if (matchedDigraph) {
    const distractors = DIGRAPH_CATALOG.filter((d) => d.digraph !== matchedDigraph.digraph).slice(0, 6);
    const picked = uniquePick(matchedDigraph, distractors, 3);
    exercises.push({
      id: `${lesson.id}-listen`,
      kind: 'listen_pick',
      promptText: `Bé hãy chạm vào ${matchedDigraph.isolatedSpeech} nhé!`,
      spokenPrompt: matchedDigraph.isolatedSpeech,
      targetAudioKey: `digraphs/${matchedDigraph.id}`,
      targetValue: matchedDigraph.digraph,
      options: picked.map((d) => ({
        value: d.digraph,
        label: d.digraph,
        role: 'digraph',
        hint: d.phoneme,
      })),
    });
  } else {
    const primaryItem = findWordItem(primaryWord) ?? WORD_BANK[0]!;
    const distractorWords = WORD_BANK.filter((w) => w.word !== primaryItem.word).slice(0, 5);
    const picked = uniquePick(primaryItem, distractorWords, 3);
    exercises.push({
      id: `${lesson.id}-listen`,
      kind: 'listen_pick',
      promptText: `Bé nghe và chọn tiếng "${primaryItem.word}" nhé!`,
      spokenPrompt: `tiếng ${primaryItem.word}.`,
      targetAudioKey: `words/${primaryItem.slug}`,
      targetValue: primaryItem.word,
      options: picked.map((w) => ({
        value: w.word,
        label: w.word,
        role: 'vowel',
        hint: w.category,
      })),
    });
  }

  // 2. Blend Build exercise (signature Montessori rail)
  const blendSpelling = spellSyllable(primaryWord);
  const onsetPool = ['b', 'c', 'm', 'd', 'g', 'nh', 'th', 'ch', 'tr', 'k', 'gh', 'qu'];
  const rimePool = ['a', 'o', 'e', 'ê', 'am', 'eo', 'anh', 'uôi', 'ươi', 'ươp', 'iêng', 'uyên'];
  const onsetTarget = blendSpelling.onset ?? 'b';
  const onsetOptions = uniquePick(onsetTarget, onsetPool, ageBand === '3-4' ? 3 : 4);
  const rimeOptions = uniquePick(blendSpelling.rime, rimePool, ageBand === '3-4' ? 3 : 4);
  const tonePool: ToneId[] = blendSpelling.isChecked ? ['sac', 'nang'] : [...TONE_ORDER];
  const toneOptions = uniquePick(blendSpelling.tone, tonePool, blendSpelling.isChecked ? 2 : 3);

  exercises.push({
    id: `${lesson.id}-blend`,
    kind: 'blend_build',
    targetWord: primaryWord,
    spelling: blendSpelling,
    onsetOptions,
    rimeOptions,
    toneOptions,
    requireTone: blendSpelling.tone !== 'ngang',
  });

  // 3. Tone Match exercise
  const toneSpelling = spellSyllable(secondaryWord);
  const toneChoicesPool: ToneId[] = toneSpelling.isChecked ? ['sac', 'nang'] : ['ngang', 'huyen', 'sac', 'hoi', 'nga', 'nang'];
  const toneChoices = uniquePick(toneSpelling.tone, toneChoicesPool, toneSpelling.isChecked ? 2 : 3);
  exercises.push({
    id: `${lesson.id}-tone`,
    kind: 'tone_match',
    baseWord: toneSpelling.tonelessBase,
    targetWord: secondaryWord,
    targetTone: toneSpelling.tone,
    toneChoices,
  });

  // 4. Letter Tracing exercise (forgiving tactile canvas)
  const traceLetter =
    LETTER_CATALOG.find((l) => l.letter === lesson.traceLetter) ?? LETTER_CATALOG[0]!;
  exercises.push({
    id: `${lesson.id}-trace`,
    kind: 'trace_letter',
    letter: traceLetter,
  });

  // 5. Word Story Reveal (bespoke illustration + synchronized karaoke spelling)
  const storyItem = findWordItem(storyWord) ?? WORD_BANK[0]!;
  exercises.push({
    id: `${lesson.id}-story`,
    kind: 'word_story',
    wordItem: storyItem,
    spelling: spellSyllable(storyItem.word),
  });

  return exercises;
}
