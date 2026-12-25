export type ToneId = 'ngang' | 'huyen' | 'sac' | 'hoi' | 'nga' | 'nang';

export type PhonemeRole = 'vowel' | 'consonant' | 'digraph' | 'tone';

export type AgeBand = '3-4' | '4-5' | '5-6';

export interface LetterEntry {
  id: string;
  letter: string;
  uppercase: string;
  phoneme: string;
  isolatedSpeech: string;
  role: 'vowel' | 'consonant';
  stage: number;
  exampleWord: string;
  exampleGloss: string;
  illustrationKey?: string;
  /** Normalized SVG path(s) inside a 0..100 viewBox for guided letter tracing */
  traceStrokes: string[];
  /** Start point [x, y] in 0..100 coordinates for the first stroke */
  traceStart: [number, number];
}

export interface DigraphEntry {
  id: string;
  digraph: string;
  uppercase: string;
  phoneme: string;
  isolatedSpeech: string;
  stage: number;
  exampleWord: string;
  exampleGloss: string;
  illustrationKey?: string;
  orthographyNote?: string;
}

export interface ToneEntry {
  id: ToneId;
  name: string;
  shortName: string;
  symbol: string;
  spokenName: string;
  metaphor: string;
  kidAction: string;
  exampleSyllable: string;
  /** Normalized SVG polyline curve in 0..100 x 0..60 for pitch visualization */
  contourPath: string;
  /** Frequency contour (Hz) for Web Audio marimba pitch glide */
  pitchHz: [number, number, number];
}

export type RimeCodaGroup =
  | 'simple'
  | 'nasal_nm'
  | 'nasal_ngnh'
  | 'checked'
  | 'offglide'
  | 'diphthong'
  | 'glide'
  | 'rare';

export interface RimeEntry {
  id: string;
  rime: string;
  family: 'simple' | 'coda' | 'diphthong' | 'glide';
  codaGroup: RimeCodaGroup;
  volume: 1 | 2;
  stage: number;
  isChecked: boolean;
  isRare?: boolean;
  sampleSentence?: string;
  spokenRime: string;
  displayText: string;
  ttsText: string;
  exampleWord: string;
}

export interface SpellingStep {
  kind: 'rime_part' | 'rime_blend' | 'onset' | 'base_blend' | 'tone' | 'final_word';
  text: string;
  spoken: string;
  role: PhonemeRole | 'syllable';
}

export interface RimeSpelling {
  rime: string;
  components: string[];
  spokenRime: string;
  isChecked: boolean;
  displayText: string;
  ttsText: string;
}

export interface SyllableSpelling {
  raw: string;
  onset: string | null;
  onsetPhonetic: string | null;
  rime: string;
  rimeParts: string[];
  spokenRime: string;
  tonelessBase: string;
  tone: ToneId;
  isChecked: boolean;
  steps: SpellingStep[];
  displayText: string;
  ttsText: string;
  orthographyRule?: string;
}

export interface BlendAutoFix {
  originalOnset: string;
  fixedOnset: string;
  ruleCode:
    | 'c_to_k'
    | 'k_to_c'
    | 'g_to_gh'
    | 'gh_to_g'
    | 'ng_to_ngh'
    | 'ngh_to_ng'
    | 'q_to_qu'
    | 'c_to_qu'
    | 'qu_o_elision'
    | 'ie_to_ye'
    | 'ye_to_ie'
    | 'qu_u_elision';
  kidExplanation: string;
}

export type BlendResult =
  | {
      valid: true;
      word: string;
      spelling: SyllableSpelling;
      autoFixed?: BlendAutoFix;
    }
  | {
      valid: false;
      reason: 'checked_rime_invalid_tone' | 'empty_rime' | 'invalid_combination';
      kidHint: string;
      suggestedTone?: ToneId;
    };

export interface WordItem {
  slug: string;
  word: string;
  category: 'Gia đình' | 'Động vật' | 'Thiên nhiên' | 'Đồ vật' | 'Thức ăn';
  meaning: string;
  sentence: string;
  stage: number;
  ageBand: AgeBand;
  illustrationKey?: string;
}

export interface AnchorLadder {
  targetToken: string;
  phrase: string;
  syllable: string;
  focusUnit: string;
  role: 'vowel' | 'consonant' | 'digraph' | 'rime';
  illustrationKey?: string;
  applicationWords: string[];
}

export interface ReadingQuestion {
  id: string;
  kind: 'riddle_choice' | 'comprehension' | 'phoneme_hunt';
  prompt: string;
  targetRimes?: string[];
  requiredCount?: number;
  options?: Array<{ label: string; correct: boolean; explanation: string; illustrationKey?: string }>;
  hint: string;
}

export interface ReadingPassage {
  id: string;
  title: string;
  author?: string;
  kind: 'poem' | 'dong_dao' | 'riddle' | 'story';
  volume: 1 | 2;
  week?: number;
  readingNumber?: number;
  memorize?: boolean;
  readMore?: boolean;
  sgkSource: string;
  audioKey: string;
  targetRimes: string[];
  lines: string[];
  illustrationKey?: string;
  questions: ReadingQuestion[];
}

export type MoralTheme = 'nep_song' | 'truong_lop' | 'gia_dinh' | 'an_toan_thien_nhien';

export interface MoralStoryPanel {
  step: number;
  heading?: string;
  lines: string[];
  kind?: 'story' | 'should_do' | 'avoid';
}

export interface MoralScenario {
  id: string;
  situation: string;
  shouldDo: boolean;
  feedback: string;
}

export interface MoralLesson {
  id: string;
  lessonNumber: number;
  title: string;
  subtitle: string;
  theme: MoralTheme;
  themeLabel: string;
  audioKey: string;
  illustrationKey: string;
  accent: 'coral' | 'ocean' | 'honey' | 'bamboo' | 'plum' | 'jade';
  targetRimes: string[];
  panels: MoralStoryPanel[];
  takeaway: string;
  scenarios: MoralScenario[];
}

export type StoryTheme = 'gia_dinh' | 'loai_vat' | 'tri_khon' | 'truyen_thuyet';

export interface StoryChapter {
  number: number;
  paragraphs: string[];
}

export interface StoryGlossaryItem {
  word: string;
  meaning: string;
}

export interface StoryTale {
  id: string;
  storyNumber: number;
  title: string;
  subtitle: string;
  theme: StoryTheme;
  themeLabel: string;
  audioKey: string;
  illustrationKey: string;
  targetRimes: string[];
  chapters: StoryChapter[];
  glossary: StoryGlossaryItem[];
  moral: string;
  questions: ReadingQuestion[];
}

export type CurriculumTrack = 'preschool' | 'sgk_full';

export interface SgkSection {
  id: string;
  volume: 1 | 2;
  title: string;
  subtitle: string;
  lessonRange: [number, number];
  accentToken: LearningStage['accentToken'];
  description: string;
}

export interface SgkFullLesson {
  id: string;
  lessonNumber: number;
  volume: 1 | 2;
  sectionId: string;
  pageRange: string;
  kind: 'letter' | 'tone' | 'rime' | 'rare_rimes' | 'review' | 'uppercase';
  title: string;
  subtitle: string;
  focusItems: string[];
  anchorLadders: AnchorLadder[];
  applicationWords: string[];
  readingLines?: string[];
  traceLetter: string;
  reviewMatrixId?: string;
  linkedReadingId?: string;
}

export interface SpellingDrillItem {
  id: string;
  prompt: string;
  blankWord: string;
  choices: string[];
  answer: string;
  fullWord: string;
  explanation: string;
}

export interface SpellingDrillSet {
  id: string;
  week: number;
  title: string;
  sgkSource: string;
  ruleHint: string;
  items: SpellingDrillItem[];
}

export interface SynthesisMatrixCell {
  colKey: string;
  label: string;
  word?: string;
  rime?: string;
  audioKey?: string;
}

export interface SynthesisMatrix {
  id: string;
  title: string;
  subtitle: string;
  sgkSource: string;
  mode: 'onset_vowel' | 'vowel_coda' | 'rime_branch';
  columns: Array<{ key: string; label: string }>;
  rows: Array<{
    key: string;
    label: string;
    note?: string;
    cells: Array<SynthesisMatrixCell | null>;
  }>;
}

export interface LineToken {
  text: string;
  kind: 'word' | 'punct';
  cleanWord?: string;
  matchedRime?: string;
}

export interface MicroLesson {
  id: string;
  stageId: number;
  order: number;
  kind?: 'standard' | 'review' | 'reading';
  sgkBadge?: string;
  title: string;
  subtitle: string;
  focusPhonemes: string[];
  targetWords: string[];
  traceLetter: string;
  recommendedAges: AgeBand[];
  anchorLadders?: AnchorLadder[];
  applicationWords?: string[];
  readingPassageId?: string;
  reviewMatrixId?: string;
}

export interface LearningStage {
  id: number;
  slug: string;
  volume: 1 | 2;
  sgkReference: string;
  title: string;
  subtitle: string;
  ageHint: string;
  accentToken: 'coral' | 'ocean' | 'honey' | 'bamboo' | 'plum' | 'jade';
  guidebookSummary: string;
  guidebookTips: string[];
  lessons: MicroLesson[];
}

export interface MasteryState {
  itemKey: string;
  itemType: 'letter' | 'digraph' | 'tone' | 'rime' | 'word';
  box: 1 | 2 | 3 | 4 | 5;
  correctCount: number;
  attemptCount: number;
  nextReviewAt: string;
  updatedAt: string;
}

export type ExerciseItem =
  | {
      id: string;
      kind: 'sgk_anchor';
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
    }
  | {
      id: string;
      kind: 'matrix_review';
      matrix: SynthesisMatrix;
      minExplorations: number;
    }
  | {
      id: string;
      kind: 'poem_reading';
      passage: ReadingPassage;
    }
  | {
      id: string;
      kind: 'listen_pick';
      promptText: string;
      spokenPrompt: string;
      targetAudioKey: string;
      targetValue: string;
      options: Array<{ value: string; label: string; role: PhonemeRole; hint?: string }>;
    }
  | {
      id: string;
      kind: 'blend_build';
      targetWord: string;
      spelling: SyllableSpelling;
      onsetOptions: string[];
      rimeOptions: string[];
      toneOptions: ToneId[];
      requireTone: boolean;
    }
  | {
      id: string;
      kind: 'tone_match';
      baseWord: string;
      targetWord: string;
      targetTone: ToneId;
      toneChoices: ToneId[];
    }
  | {
      id: string;
      kind: 'trace_letter';
      letter: LetterEntry;
    }
  | {
      id: string;
      kind: 'word_story';
      wordItem: WordItem;
      spelling: SyllableSpelling;
    };

export type PoemOrigin = 'dong_dao' | 'ca_dao' | 'new';

export interface PoemWord {
  /** As printed, punctuation included. */
  text: string;
  /** Lower case without punctuation: what is said aloud and compared. */
  said: string;
}

export interface PoemLine {
  text: string;
  words: PoemWord[];
  /** Number of tiếng in each beat; adds up to the length of `words`. */
  beats: number[];
  /** What to strike on each beat, in order. */
  strokes: PoemInstrument[];
  /** Key of the small picture at the head of the line, for a child who cannot read yet. */
  picture: string;
}

/** Drum, wood block and hand gong. */
export type PoemInstrument = 'trong' | 'mo' | 'thanh-la';

/** The thing a tiếng hides behind in "Nhớ thơ": lotus leaf, basket, lantern, conical hat, water jar, cloud. */
export type PoemHideout = 'la-sen' | 'gio' | 'den-long' | 'non-la' | 'chum' | 'may';

/** A tiếng that hides in "Nhớ thơ". The child finds it by ear: only the answer rhymes with the echo. */
export interface PoemGap {
  line: number;
  word: number;
  answer: string;
  echo: { line: number; word: number };
  options: string[];
  /** What the teacher says: the poem up to the hidden tiếng, then one part for each option in order. */
  ask: string[];
}

/** One recording: what is said, line by line, so the screen can follow the voice. */
export interface PoemClip {
  key: string;
  lines: string[];
}

export interface Poem {
  id: string;
  title: string;
  band: AgeBand;
  origin: PoemOrigin;
  source: string;
  illustrationKey: string;
  /** Which part of the square painting a lower frame keeps: 0 its top, 1 its foot. */
  artFocus: number;
  audioKey: string;
  lines: PoemLine[];
  gaps: PoemGap[];
  hideout: PoemHideout;
  /** How a grown-up plays the poem with the child, in movements. */
  play: string;
  /** One open question to talk about after reading. */
  talk: string;
}

export interface PoemBed {
  band: AgeBand;
  name: string;
  ages: string;
  /** For parents: why these poems suit this age. */
  why: string;
}

export interface OldPoemBook {
  title: string;
  /** null when the source page names none. */
  author: string | null;
  publisher: string;
  year: number;
}
