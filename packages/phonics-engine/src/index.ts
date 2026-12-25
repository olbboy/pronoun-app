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
  MoralLesson,
  MoralScenario,
  MoralStoryPanel,
  MoralTheme,
  OldPoemBook,
  PhonemeRole,
  Poem,
  PoemBed,
  PoemClip,
  PoemGap,
  PoemHideout,
  PoemInstrument,
  PoemLine,
  PoemOrigin,
  PoemWord,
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
  StoryChapter,
  StoryGlossaryItem,
  StoryTale,
  StoryTheme,
  SyllableSpelling,
  SynthesisMatrix,
  SynthesisMatrixCell,
  ToneEntry,
  ToneId,
  WordItem,
} from './types.ts';

export { DIGRAPH_CATALOG, LETTER_CATALOG } from './alphabet.ts';
export {
  buildMoralLessonAudioScript,
  buildStoryTaleAudioScript,
  type AudioSegmentSpec,
} from './audio-script.ts';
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
export { MORAL_LESSONS, findMoralLessonById } from './ethics-lessons.ts';
export { OLD_POEM_BOOKS } from './old-poem-books.ts';
export { POEMS, POEM_BEDS, findPoemById, getRecommendedPoemBand, poemClips, poemsInBand, rhymes } from './poems.ts';
export {
  READING_PASSAGES,
  SYNTHESIS_MATRICES,
  findReadingPassageById,
  findSynthesisMatrixById,
  tokenizeVietnameseLine,
} from './readings.ts';
export { TAP_DOC_36_PASSAGES } from './readings-tapdoc.ts';
export { STORY_TALES, findStoryTaleById } from './story-tales.ts';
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
import { MORAL_LESSONS } from './ethics-lessons.ts';
import { READING_PASSAGES, SYNTHESIS_MATRICES } from './readings.ts';
import { RIME_CATALOG } from './rimes.ts';
import { SGK_125_LESSONS, SGK_SECTIONS } from './sgk-lessons.ts';
import { SPELLING_DRILLS } from './spelling-drills.ts';
import { STORY_TALES } from './story-tales.ts';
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

export function getMoralLessons() {
  return MORAL_LESSONS;
}

export function getStoryTales() {
  return STORY_TALES;
}
