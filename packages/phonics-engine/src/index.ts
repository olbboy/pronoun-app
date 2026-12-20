export type {
  AgeBand,
  AnchorLadder,
  BlendAutoFix,
  BlendResult,
  CurriculumTrack,
  DigraphEntry,
  ExerciseItem,
  LearningStage,
  LetterEntry,
  LineToken,
  MasteryState,
  MicroLesson,
  PhonemeRole,
  ReadingPassage,
  ReadingQuestion,
  RimeCodaGroup,
  RimeEntry,
  RimeSpelling,
  SgkFullLesson,
  SgkSection,
  SpellingDrillItem,
  SpellingDrillSet,
  SpellingStep,
  SyllableSpelling,
  SynthesisMatrix,
  SynthesisMatrixCell,
  ToneEntry,
  ToneId,
  WordItem,
} from './types.ts';

export { DIGRAPH_CATALOG, LETTER_CATALOG } from './alphabet.ts';
export {
  CURRICULUM_STAGES,
  TONE_PLAYGROUND_BASES,
  WORD_BANK,
  findLessonById,
  findWordItem,
  getRecommendedStartStage,
  getSpellAudioKeyForWord,
  getTonePlaygroundExtraSyllables,
} from './curriculum.ts';
export { computeNextMastery, generateLessonExercises } from './mastery.ts';
export {
  READING_PASSAGES,
  SYNTHESIS_MATRICES,
  findReadingPassageById,
  findSynthesisMatrixById,
  tokenizeVietnameseLine,
} from './readings.ts';
export { TAP_DOC_36_PASSAGES } from './readings-tapdoc.ts';
export { RIME_CATALOG, getRimeAudioKey, toRimeAudioSlug } from './rimes.ts';
export {
  SGK_125_LESSONS,
  SGK_SECTIONS,
  buildDynamicReviewMatrix,
  findSgkLessonById,
  findSgkLessonByNumber,
  searchSgkLessons,
  toMicroLesson,
} from './sgk-lessons.ts';
export { blendSyllable, spellRime, spellSyllable, splitSyllable } from './speller.ts';
export { SPELLING_DRILLS } from './spelling-drills.ts';
export { TONE_CATALOG, TONE_ORDER, applyToneToSyllable, isCheckedToken, stripTone } from './tones.ts';

import { DIGRAPH_CATALOG, LETTER_CATALOG } from './alphabet.ts';
import { CURRICULUM_STAGES } from './curriculum.ts';
import { READING_PASSAGES, SYNTHESIS_MATRICES } from './readings.ts';
import { RIME_CATALOG } from './rimes.ts';
import { SGK_125_LESSONS, SGK_SECTIONS } from './sgk-lessons.ts';
import { SPELLING_DRILLS } from './spelling-drills.ts';
import { TONE_CATALOG } from './tones.ts';

export function getLetterCatalog() {
  return LETTER_CATALOG;
}

export function getDigraphCatalog() {
  return DIGRAPH_CATALOG;
}

export function getToneCatalog() {
  return TONE_CATALOG;
}

export function getRimeCatalog() {
  return RIME_CATALOG;
}

export function getCurriculumStages() {
  return CURRICULUM_STAGES;
}

export function getReadingPassages() {
  return READING_PASSAGES;
}

export function getSynthesisMatrices() {
  return SYNTHESIS_MATRICES;
}

export function getSgkFullLessons() {
  return SGK_125_LESSONS;
}

export function getSgkSections() {
  return SGK_SECTIONS;
}

export function getSpellingDrills() {
  return SPELLING_DRILLS;
}
