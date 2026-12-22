/**
 * Every sentence the native app says besides the lesson clips: questions and their answers, reasons,
 * hints, word meanings, tone stories and spelling rules. A child who cannot read only has these.
 *
 * The app looks a recording up by the exact text it is about to say, through `lines` in the audio
 * manifest, so the texts here must be written exactly as the views build them. Swift tests check the
 * coverage of the lesson data.
 */
import { createHash } from 'node:crypto';
import {
  CURRICULUM_STAGES,
  DIGRAPH_CATALOG,
  LETTER_CATALOG,
  MORAL_LESSONS,
  READING_PASSAGES,
  RIME_CATALOG,
  SGK_125_LESSONS,
  SPELLING_DRILLS,
  STORY_TALES,
  TONE_CATALOG,
  WORD_BANK,
  blendSyllable,
  generateLessonExercises,
  getSpellAudioKeyForWord,
  getTonePlaygroundExtraSyllables,
  spellSyllable,
  tokenizeVietnameseLine,
} from '../packages/phonics-engine/src/index.ts';

const ONSETS = 'b c d đ g h k l m n p q r s t v x ch gh gi kh ng ngh nh ph qu th tr'.split(' ');

/** Names in Khám phá that no lesson teaches, said one tiếng at a time. */
const DISCOVER_WORDS = ['chong chóng', 'trống', 'đèn sao', 'thuyền', 'chuông', 'diều', 'tàu buồm', 'đình làng',
  'nhà', 'suối', 'chim', 'cầu', 'bướm', 'đèn', 'trăng', 'núi', 'buồm', 'sen', 'đình', 'hoa', 'mây', 'cỏ'];

/** How a teacher says the letters that are quoted in a spelling rule. */
const LETTER_NAMES = {
  c: 'cờ', k: 'ca', q: 'quy', g: 'gờ', gh: 'gờ kép', h: 'hờ', ng: 'ngờ', ngh: 'ngờ kép', qu: 'quờ',
  iê: 'i ê', yê: 'y dài ê', l: 'lờ', n: 'nờ', s: 'sờ', x: 'xờ', r: 'rờ', d: 'dờ', gi: 'gi', tr: 'trờ',
};
const letterName = (text) => LETTER_NAMES[text] ?? text;

/**
 * What the voice is given to read. Several texts can share one recording: a rule that names each
 * vần on screen is said once as "vần này", because the child has just heard that vần.
 */
export function spokenForm(text) {
  const isRule = /^(Phân biệt|Nhớ|Ôn|Trước vần|Phép màu|Khi đi sau|Âm đầu)/.test(text);
  const said = text
    .replace(/^Trước vần "[^"]+"/, 'Trước vần này')
    .replace(/^Vần "[^"]+" kết thúc/, 'Vần này kết thúc')
    .replace(/với vần "[^"]+" đâu/, 'với vần này đâu')
    .replace(/Phép màu SGK Tập 2 \(Bài \d+\)/g, 'Phép màu chính tả')
    .replace(/\s*\([´.~]\)/g, '')
    .replace(/[“”]/g, '')
    .replace(/(\S+ờ) \([a-zđ]\)/g, '$1')
    .replace(/"([^"]+)"/g, (_, quoted) => letterName(quoted))
    .replace(/(âm đầu|bằng) (l|n|s|x|r|d|tr)(?=[.!, ])/g, (_, before, letter) => `${before} ${letterName(letter)}`)
    .replace(/(Phân biệt|với) (s|x)(?= \()/g, (_, before, letter) => `${before} ${letterName(letter)}`)
    .replace(/(\p{L}+)\/(\p{L}+)(?:\/(\p{L}+))?/gu, (_, ...m) => m.slice(0, 3).filter(Boolean).map(letterName).join(', '))
    .replace(/ \+ (?:dấu )?(sắc|huyền|hỏi|ngã|nặng)/g, ', dấu $1')
    .replace(/ \+ /g, ', ')
    .replace(/\((?=[hcs]ờ, )/g, '(đọc là ')
    .replace(/\s*\((uốn lưỡi|nhẹ): /g, ' (')
    .replace(/\((?=[^)]*,)/g, isRule ? '(như ' : '(')
    .replace(/\s*\(([^)]+)\)(?=[.!?,;:]|$)/g, ', $1')
    .replace(/\s*\(([^)]+)\)/g, ', $1,')
    .replace(/\s+[—–/-]\s+/g, ', ')
    .replace(/\s*(?:\.{3}|…)\s*(?=[.!?,]|$)/g, '')
    .replace(/\s*(?:\.{3}|…)/g, ',')
    // Vbee refuses this one as a single long sentence.
    .replace(/rờ, dờ, gi, (.*), và vần ua/, 'rờ, dờ và gi, $1. Ôn cả vần ua')
    .replace(/([.!?])\.(?=\s|$)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return /[.!?…]$/.test(said) ? said : `${said}.`;
}

function questionLines(question) {
  const options = question.options ?? [];
  return [question.prompt, question.hint, ...options.map((o) => o.label), ...options.filter((o) => o.correct).map((o) => o.explanation)];
}

function blendLines() {
  const lines = [];
  for (const { rime } of RIME_CATALOG) {
    for (const onset of [null, ...ONSETS]) {
      for (const tone of TONE_CATALOG) {
        const result = blendSyllable(onset, rime, tone.id);
        lines.push(result.valid ? result.autoFixed?.kidExplanation : result.kidHint);
      }
    }
  }
  return lines;
}

/** All lines, each once, with nothing empty. */
export function spokenLines() {
  const lines = [
    ...READING_PASSAGES.flatMap((p) => p.questions.flatMap(questionLines)),
    ...STORY_TALES.flatMap((s) => [...s.questions.flatMap(questionLines), ...s.glossary.map((g) => `${g.word}. ${g.meaning}`)]),
    'Bé chạm vào một từ khó để nghe nghĩa nhé!',
    ...MORAL_LESSONS.flatMap((m) => m.scenarios.flatMap((s) => [s.situation, s.feedback])),
    'Nên.', 'Hay không nên?',
    ...SPELLING_DRILLS.flatMap((d) => [d.ruleHint, ...d.items.flatMap((i) => [i.fullWord, i.explanation])]),
    ...TONE_CATALOG.map((t) => `${t.metaphor}. ${t.kidAction}.`),
    ...WORD_BANK.map((w) => `${w.sentence}. ${w.meaning}`),
    ...DISCOVER_WORDS.flatMap((w) => w.split(' ')).filter((w) => !WORD_BANK.some((known) => known.word === w)),
    ...getTonePlaygroundExtraSyllables().map((s) => s.word),
    ...blendLines(),
  ];
  return [...new Set(lines.filter(Boolean))];
}

/** Tiếng a lesson says whole, and those it spells aloud, that have no clip of their own. */
export function lessonSyllables() {
  const said = new Set();
  const spelled = new Set([...LETTER_CATALOG, ...DIGRAPH_CATALOG].map((entry) => entry.exampleWord));
  const lessons = [...CURRICULUM_STAGES.flatMap((stage) => stage.lessons), ...SGK_125_LESSONS];
  for (const lesson of lessons) {
    for (const word of lesson.targetWords ?? []) spelled.add(word);
    for (const age of ['3-4', '4-5', '5-6']) {
      for (const exercise of generateLessonExercises(lesson.id, age)) {
        for (const word of exercise.applicationWords ?? []) spelled.add(word);
        for (const ladder of exercise.ladders ?? []) {
          spelled.add(ladder.syllable);
          for (const word of ladder.phrase.split(' ')) said.add(word);
        }
        if (exercise.targetWord) {
          said.add(exercise.targetWord);
          spelled.add(exercise.targetWord);
        }
        if (exercise.spelling) spelled.add(exercise.spelling.raw);
        for (const cell of exercise.matrix?.rows.flatMap((row) => row.cells) ?? []) {
          if (cell?.word && !cell.audioKey) spelled.add(cell.word);
        }
      }
    }
  }
  const known = new Set([...WORD_BANK.map((item) => item.word), ...LETTER_CATALOG.map((l) => l.letter), ...RIME_CATALOG.map((r) => r.rime)]);
  const bare = (word) => word.toLowerCase().replace(/[^\p{L}]/gu, '');
  return {
    said: [...new Set([...said].map(bare))].filter((word) => word && !known.has(word)),
    spelled: [...spelled].filter((word) => word && !getSpellAudioKeyForWord(word)),
  };
}

/** Tiếng a child can tap in a book; the app spells the one that is tapped. */
export function bookSyllables() {
  const lines = [
    ...READING_PASSAGES.flatMap((passage) => passage.lines),
    ...STORY_TALES.flatMap((story) => [...story.chapters.flatMap((chapter) => chapter.paragraphs), story.moral]),
    ...MORAL_LESSONS.flatMap((lesson) => [...lesson.panels.flatMap((panel) => panel.lines), lesson.takeaway]),
  ];
  const tapped = new Set(lines.flatMap((line) => tokenizeVietnameseLine(line)).map((token) => token.cleanWord));
  return [...tapped].filter((word) => word && !getSpellAudioKeyForWord(word));
}

const lineKeyOf = (spoken) => `line/${createHash('sha1').update(spoken, 'utf8').digest('hex').slice(0, 10)}`;

/** Key of the recording that says `text`. */
export const lineKey = (text) => lineKeyOf(spokenForm(text));

/** One recording per distinct sound, and the texts of the app that use it. */
export function lineRecordings() {
  const recordings = new Map();
  const add = (kind, text, segments) => {
    const key = lineKey(text);
    if (!recordings.has(key)) recordings.set(key, { key, kind, segments, texts: [] });
    recordings.get(key).texts.push(text);
  };
  for (const text of spokenLines()) add(text.includes(' ') ? 'sentence' : 'syllable', text, [spokenForm(text)]);
  const { said, spelled } = lessonSyllables();
  const done = new Set(spokenLines());
  for (const word of said) if (!done.has(word)) add('syllable', word, [spokenForm(word)]);
  for (const text of new Set([...spelled, ...bookSyllables()].map((word) => spellSyllable(word).ttsText))) {
    add('spelling', text, text.split('.').map((part) => part.trim()).filter(Boolean));
  }
  return [...recordings.values()];
}

/** Onset ("" for none), then rime, then the tones whose tiếng is spelled by a lesson clip or a line. */
export function blendsWithVoice(recordings) {
  const said = new Set(recordings.flatMap(({ texts }) => texts));
  const table = {};
  for (const onset of [null, ...ONSETS]) {
    for (const { rime } of RIME_CATALOG) {
      for (const { id: tone } of TONE_CATALOG) {
        const blend = blendSyllable(onset, rime, tone);
        if (!blend.valid || !(getSpellAudioKeyForWord(blend.word) || said.has(blend.spelling.ttsText))) continue;
        ((table[onset ?? ''] ??= {})[rime] ??= []).push(tone);
      }
    }
  }
  return table;
}
