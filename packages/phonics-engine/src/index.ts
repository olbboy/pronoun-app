export type {
  AgeBand,
  BlendAutoFix,
  BlendResult,
  DigraphEntry,
  ExerciseItem,
  LearningStage,
  LetterEntry,
  MasteryState,
  MicroLesson,
  PhonemeRole,
  RimeEntry,
  RimeSpelling,
  SpellingStep,
  SyllableSpelling,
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
export { RIME_CATALOG, getRimeAudioKey, toRimeAudioSlug } from './rimes.ts';
export { blendSyllable, spellRime, spellSyllable } from './speller.ts';
export { TONE_CATALOG, TONE_ORDER, applyToneToSyllable, isCheckedToken, stripTone } from './tones.ts';

import { DIGRAPH_CATALOG, LETTER_CATALOG } from './alphabet.ts';
import { CURRICULUM_STAGES } from './curriculum.ts';
import { RIME_CATALOG } from './rimes.ts';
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
