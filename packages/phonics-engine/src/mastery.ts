import { DIGRAPH_CATALOG, LETTER_CATALOG } from './alphabet.ts';
import { findLessonById, findWordItem, WORD_BANK } from './curriculum.ts';
import { findReadingPassageById, findSynthesisMatrixById } from './readings.ts';
import { getRimeAudioKey, RIME_CATALOG } from './rimes.ts';
import { buildDynamicReviewMatrix, findSgkLessonById } from './sgk-lessons.ts';
import { spellSyllable } from './speller.ts';
import { TONE_ORDER } from './tones.ts';
import type { AgeBand, AnchorLadder, ExerciseItem, MasteryState, MicroLesson, ToneId, WordItem } from './types.ts';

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

function buildDefaultLadders(lesson: MicroLesson): AnchorLadder[] {
  if (lesson.anchorLadders && lesson.anchorLadders.length > 0) {
    return lesson.anchorLadders;
  }
  const ladders: AnchorLadder[] = [];
  const words = lesson.targetWords.slice(0, 2);
  words.forEach((word, idx) => {
    const focus = lesson.focusPhonemes[idx] ?? lesson.focusPhonemes[0] ?? word;
    const item = findWordItem(word);
    const matchedLetter = LETTER_CATALOG.find((l) => l.letter === focus);
    const matchedDigraph = DIGRAPH_CATALOG.find((d) => d.digraph === focus);
    const role: AnchorLadder['role'] = matchedDigraph
      ? 'digraph'
      : matchedLetter
        ? matchedLetter.role
        : 'rime';
    ladders.push({
      targetToken: focus,
      phrase: item ? `${item.word} (${item.category.toLowerCase()})` : word,
      syllable: word,
      focusUnit: focus,
      role,
      illustrationKey: item?.illustrationKey,
      applicationWords: lesson.targetWords,
    });
  });
  return ladders;
}

function buildListenPickExercise(lesson: MicroLesson, primaryWord: string): ExerciseItem {
  const firstFocus = lesson.focusPhonemes[0] ?? 'a';
  const matchedLetter = LETTER_CATALOG.find((l) => l.letter === firstFocus);
  const matchedDigraph = DIGRAPH_CATALOG.find((d) => d.digraph === firstFocus);
  const matchedRime = RIME_CATALOG.find((r) => r.rime === firstFocus && r.family !== 'simple');

  if (matchedLetter) {
    const distractors = LETTER_CATALOG.filter((l) => l.letter !== matchedLetter.letter).slice(0, 6);
    const picked = uniquePick(matchedLetter, distractors, 3);
    return {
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
    };
  }
  if (matchedDigraph) {
    const distractors = DIGRAPH_CATALOG.filter((d) => d.digraph !== matchedDigraph.digraph).slice(0, 6);
    const picked = uniquePick(matchedDigraph, distractors, 3);
    return {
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
    };
  }
  if (matchedRime && lesson.id.startsWith('sgk-')) {
    const sameFamily = RIME_CATALOG.filter(
      (r) => r.rime !== matchedRime.rime && r.family === matchedRime.family
    );
    const picked = uniquePick(matchedRime, sameFamily, 3);
    return {
      id: `${lesson.id}-listen`,
      kind: 'listen_pick',
      promptText: `Bé nghe và chạm vào vần "${matchedRime.rime}" nhé!`,
      spokenPrompt: matchedRime.ttsText,
      targetAudioKey: getRimeAudioKey(matchedRime.rime),
      targetValue: matchedRime.rime,
      options: picked.map((r) => ({
        value: r.rime,
        label: r.rime,
        role: 'vowel',
        hint: r.exampleWord,
      })),
    };
  }
  const primaryItem = findWordItem(primaryWord) ?? WORD_BANK[0]!;
  const distractorWords = WORD_BANK.filter((w) => w.word !== primaryItem.word).slice(0, 5);
  const picked = uniquePick(primaryItem, distractorWords, 3);
  return {
    id: `${lesson.id}-listen`,
    kind: 'listen_pick',
    promptText: `Bé nghe và chọn tiếng "${primaryItem.word}" nhé!`,
    spokenPrompt: primaryItem.word,
    targetAudioKey: `words/${primaryItem.slug}`,
    targetValue: primaryItem.word,
    options: picked.map((w) => ({
      value: w.word,
      label: w.word,
      role: 'vowel',
      hint: w.category,
    })),
  };
}

function buildBlendExercise(lesson: MicroLesson, targetWord: string, ageBand: AgeBand): ExerciseItem {
  const blendSpelling = spellSyllable(targetWord);
  const onsetPool = ['b', 'c', 'm', 'd', 'g', 'nh', 'th', 'ch', 'tr', 'k', 'gh', 'qu', 'ph', 'gi', 'l', 'n', 's', 't', 'v', 'h', 'kh'];
  const rimePool = ['a', 'o', 'e', 'ê', 'am', 'an', 'eo', 'anh', 'im', 'um', 'iêu', 'yêu', 'uôi', 'ươi', 'ươp', 'iêng', 'uyên', 'oa'];
  const onsetTarget = blendSpelling.onset ?? 'b';
  const onsetOptions = uniquePick(onsetTarget, onsetPool, ageBand === '3-4' ? 3 : 4);
  const rimeOptions = uniquePick(blendSpelling.rime, rimePool, ageBand === '3-4' ? 3 : 4);
  const tonePool: ToneId[] = blendSpelling.isChecked ? ['sac', 'nang'] : [...TONE_ORDER];
  const toneOptions = uniquePick(blendSpelling.tone, tonePool, blendSpelling.isChecked ? 2 : 3);

  return {
    id: `${lesson.id}-blend`,
    kind: 'blend_build',
    targetWord,
    spelling: blendSpelling,
    onsetOptions,
    rimeOptions,
    toneOptions,
    requireTone: blendSpelling.tone !== 'ngang',
  };
}

function buildToneExercise(lesson: MicroLesson, secondaryWord: string): ExerciseItem {
  const toneSpelling = spellSyllable(secondaryWord);
  const toneChoicesPool: ToneId[] = toneSpelling.isChecked
    ? ['sac', 'nang']
    : ['ngang', 'huyen', 'sac', 'hoi', 'nga', 'nang'];
  const toneChoices = uniquePick(toneSpelling.tone, toneChoicesPool, toneSpelling.isChecked ? 2 : 3);
  return {
    id: `${lesson.id}-tone`,
    kind: 'tone_match',
    baseWord: toneSpelling.tonelessBase,
    targetWord: secondaryWord,
    targetTone: toneSpelling.tone,
    toneChoices,
  };
}

function buildStoryExercise(lesson: MicroLesson, storyWord: string, fallbackSentence?: string): ExerciseItem {
  const existing = findWordItem(storyWord);
  const cleanWord = storyWord.normalize('NFC').trim().toLowerCase();
  const storyItem: WordItem =
    existing ?? {
      slug: cleanWord,
      word: cleanWord,
      category: 'Đồ vật',
      meaning: `Tiếng mẫu trong ${lesson.title}`,
      sentence: fallbackSentence ?? `Bé tập đánh vần và đọc trơn tiếng "${cleanWord}" trong ${lesson.title}.`,
      stage: lesson.stageId,
      ageBand: '5-6',
      illustrationKey: lesson.anchorLadders?.[0]?.illustrationKey,
    };
  return {
    id: `${lesson.id}-story`,
    kind: 'word_story',
    wordItem: storyItem,
    spelling: spellSyllable(storyItem.word),
  };
}

export function generateLessonExercises(lessonId: string, ageBand: AgeBand = '4-5'): ExerciseItem[] {
  const lesson = findLessonById(lessonId);
  if (!lesson) return [];

  const sgkFull = findSgkLessonById(lessonId);
  const exercises: ExerciseItem[] = [];
  // Prefer a word with an onset for blend_build so kids can pick both onset + rime cleanly
  const blendableWord =
    lesson.targetWords.find((w) => Boolean(spellSyllable(w).onset)) ?? lesson.targetWords[0] ?? 'ba';
  const primaryWord = blendableWord;
  const secondaryWord = lesson.targetWords.find((w) => w !== primaryWord) ?? primaryWord;
  const storyWord = lesson.targetWords[lesson.targetWords.length - 1] ?? primaryWord;
  const lessonKind = lesson.kind ?? 'standard';
  const fallbackSentence = sgkFull?.readingLines?.[0];

  // Review lessons (Ôn tập Ma trận SGK 1990/1996)
  if (lessonKind === 'review') {
    const matrix =
      (lesson.reviewMatrixId ? findSynthesisMatrixById(lesson.reviewMatrixId) : undefined) ??
      (sgkFull ? buildDynamicReviewMatrix(sgkFull) : undefined);
    if (matrix) {
      exercises.push({
        id: `${lesson.id}-matrix`,
        kind: 'matrix_review',
        matrix,
        minExplorations: ageBand === '3-4' ? 2 : 3,
      });
    }
    if (sgkFull?.readingLines && sgkFull.readingLines.length > 0 && sgkFull.lessonNumber >= 123) {
      exercises.push({
        id: `${lesson.id}-anchor`,
        kind: 'sgk_anchor',
        title: lesson.title,
        sgkBadge: lesson.sgkBadge ?? 'Ôn luyện SGK Tiếng Việt 1',
        ladders: buildDefaultLadders(lesson),
        applicationWords: lesson.applicationWords ?? lesson.targetWords,
        poemExcerpt: {
          title: lesson.title,
          lines: sgkFull.readingLines,
          targetRimes: lesson.focusPhonemes,
        },
      });
    }
    exercises.push(buildListenPickExercise(lesson, primaryWord));
    exercises.push(buildBlendExercise(lesson, primaryWord, ageBand));
    exercises.push(buildToneExercise(lesson, secondaryWord));
    exercises.push(buildStoryExercise(lesson, storyWord, fallbackSentence));
    return exercises;
  }

  // Reading lessons (Chặng 6: Tập Đọc Thơ, Đồng Dao & Câu Đố SGK 1996 Tập 2)
  if (lessonKind === 'reading') {
    const passage = lesson.readingPassageId ? findReadingPassageById(lesson.readingPassageId) : undefined;
    if (passage) {
      exercises.push({
        id: `${lesson.id}-reading`,
        kind: 'poem_reading',
        passage,
      });
    }
    exercises.push(buildBlendExercise(lesson, primaryWord, ageBand));
    exercises.push(buildToneExercise(lesson, secondaryWord));
    exercises.push(buildStoryExercise(lesson, storyWord, fallbackSentence));
    return exercises;
  }

  // Standard lessons: Step 0 SGK Visual Anchor Ladder + 5 multi-sensory practice steps
  const linkedPassage = lesson.readingPassageId ? findReadingPassageById(lesson.readingPassageId) : undefined;
  const poemExcerpt = linkedPassage
    ? {
        title: linkedPassage.title,
        lines: linkedPassage.lines,
        targetRimes: linkedPassage.targetRimes,
        audioKey: linkedPassage.audioKey,
      }
    : sgkFull?.readingLines && sgkFull.readingLines.length > 0
      ? {
          title: sgkFull.kind === 'rare_rimes' ? 'Bảng câu mẫu vần ít dùng SGK' : 'Câu / Thơ ứng dụng SGK',
          lines: sgkFull.readingLines,
          targetRimes: lesson.focusPhonemes,
        }
      : undefined;

  exercises.push({
    id: `${lesson.id}-anchor`,
    kind: 'sgk_anchor',
    title: lesson.title,
    sgkBadge: lesson.sgkBadge ?? 'Trang sách mẫu SGK Tiếng Việt 1',
    ladders: buildDefaultLadders(lesson),
    applicationWords: lesson.applicationWords ?? lesson.targetWords,
    poemExcerpt,
  });

  // 1. Listen & Pick phoneme/rime/word
  exercises.push(buildListenPickExercise(lesson, primaryWord));

  // 2. Blend Build exercise (signature Montessori rail)
  exercises.push(buildBlendExercise(lesson, primaryWord, ageBand));

  // 3. Tone Match exercise
  exercises.push(buildToneExercise(lesson, secondaryWord));

  // 4. Letter Tracing exercise (forgiving tactile canvas)
  const traceLetter =
    LETTER_CATALOG.find((l) => l.letter === lesson.traceLetter) ?? LETTER_CATALOG[0]!;
  exercises.push({
    id: `${lesson.id}-trace`,
    kind: 'trace_letter',
    letter: traceLetter,
  });

  // 5. Word Story Reveal
  exercises.push(buildStoryExercise(lesson, storyWord, fallbackSentence));

  return exercises;
}
