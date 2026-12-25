import { POEM_SOURCES, type PoemSource } from './poems-data.ts';
import { spellSyllable } from './speller.ts';
import type { AgeBand, Poem, PoemBed, PoemClip, PoemGap, PoemInstrument, PoemLine, PoemWord } from './types.ts';

/** The three beds of Đồng Thơ, named after the classes every kindergarten has. */
export const POEM_BEDS: readonly PoemBed[] = [
  {
    band: '3-4',
    name: 'Mầm',
    ages: '3–4 tuổi',
    why: 'Mỗi dòng nhiều nhất bốn tiếng, bài nào cũng có động tác để bé vừa đọc vừa chơi.',
  },
  {
    band: '4-5',
    name: 'Chồi',
    ages: '4–5 tuổi',
    why: 'Dòng dài hơn, có câu chuyện nhỏ và vần rõ để bé đoán tiếng tiếp theo.',
  },
  {
    band: '5-6',
    name: 'Lá',
    ages: '5–6 tuổi',
    why: 'Ca dao lục bát và thơ kể chuyện, để bé đọc thuộc cả bài và nói điều mình nghĩ.',
  },
];

const CHOICES: Record<AgeBand, number> = { '3-4': 2, '4-5': 3, '5-6': 3 };

/** The part of a tiếng that rhymes: its vần without tone and without the rounding glide (quê – dê). Lục bát also pairs ây with ay. */
function rhymeKey(said: string): string {
  return spellSyllable(said)
    .rime.replace(/^o(?=[aăe])/, '')
    .replace(/^u(?=[âêơy])/, '')
    .replace(/^y/, 'i')
    .replace('ây', 'ay');
}

/** Whether two different tiếng rhyme, whatever their tones. */
export function rhymes(a: string, b: string): boolean {
  return a !== b && rhymeKey(a) === rhymeKey(b);
}

function toWord(text: string): PoemWord {
  return { text, said: text.toLowerCase().replace(/[^\p{L}]/gu, '') };
}

/** One more instrument with each age: only the drum, then drum and wood block in turn, then a gong to close the line. */
function strokesFor(band: AgeBand, beats: number): PoemInstrument[] {
  return Array.from({ length: beats }, (_, beat) => {
    if (band === '3-4') return 'trong';
    if (band === '5-6' && beat === beats - 1) return 'thanh-la';
    return beat % 2 === 0 ? 'trong' : 'mo';
  });
}

/** Reads one authored line: `/` ends a beat, `*` marks a tiếng that hides. */
function readLine(source: string, band: AgeBand, picture: string): { line: PoemLine; hidden: number[] } {
  const words: PoemWord[] = [];
  const beats: number[] = [];
  const hidden: number[] = [];
  for (const beat of source.split('/')) {
    const tokens = beat.trim().split(/\s+/);
    beats.push(tokens.length);
    for (const token of tokens) {
      if (token.includes('*')) hidden.push(words.length);
      words.push(toWord(token.replace('*', '')));
    }
  }
  const text = words.map((w) => w.text).join(' ');
  return { line: { text, words, beats, strokes: strokesFor(band, beats.length), picture: `mini/${picture}` }, hidden };
}

function findEcho(lines: PoemLine[], line: number, word: number): PoemGap['echo'] | undefined {
  const answer = lines[line]!.words[word]!.said;
  for (let l = line; l >= 0; l -= 1) {
    const words = lines[l]!.words;
    for (let w = l === line ? word - 1 : words.length - 1; w >= 0; w -= 1) {
      if (rhymes(words[w]!.said, answer)) return { line: l, word: w };
    }
  }
  return undefined;
}

/** "Cho cháu về quê, cho… gì nhỉ?", then "thụp," "hay là dê?" */
function askAloud(lines: PoemLine[], gap: Pick<PoemGap, 'line' | 'word' | 'echo'>, options: string[]): string[] {
  const heard = lines.slice(gap.echo.line, gap.line).map((line) => line.text);
  const before = lines[gap.line]!.words.slice(0, gap.word).map((word) => word.text).join(' ');
  heard.push(before ? `${before}… gì nhỉ?` : 'Rồi đến tiếng gì nhỉ?');
  const text = heard
    .map((part, i) => (i === 0 || /[.!?…”]$/.test(heard[i - 1]!) ? part : part.charAt(0).toLowerCase() + part.slice(1)))
    .join(' ')
    .replace(/[“”]/g, '');
  return [
    text.charAt(0).toUpperCase() + text.slice(1),
    ...options.map((option, i) => (i === options.length - 1 ? `hay là ${option}?` : `${option},`)),
  ];
}

function buildPoem(source: PoemSource): Poem {
  const pictures = source.pictures.split(' ');
  if (pictures.length !== source.lines.length) throw new Error(`Poem "${source.id}": ${source.lines.length} lines but ${pictures.length} pictures.`);
  const read = source.lines.map((line, i) => readLine(line, source.band, pictures[i]!));
  const lines = read.map((r) => r.line);
  const spots = read.flatMap((r, line) => r.hidden.map((word) => ({ line, word })));
  const answers = spots.map((s) => lines[s.line]!.words[s.word]!.said);
  // Wrong choices are tiếng of the same poem: other hidden ones first, then the ends of its lines.
  const pool = [...new Set([...answers, ...lines.map((l) => l.words.at(-1)!.said)])];

  const gaps = spots.map((spot, index): PoemGap => {
    const answer = answers[index]!;
    const echo = findEcho(lines, spot.line, spot.word);
    if (!echo) throw new Error(`Poem "${source.id}": nothing before "${answer}" rhymes with it.`);
    const others = pool.filter((said) => said.length > 1 && said !== answer && !rhymes(said, answer));
    const wrong: string[] = [];
    for (let step = 1; wrong.length < CHOICES[source.band] - 1 && step <= pool.length; step += 1) {
      const said = others[(index + step) % others.length]!;
      if (!wrong.includes(said)) wrong.push(said);
    }
    const options = [...wrong];
    options.splice((index + source.title.length) % CHOICES[source.band], 0, answer);
    return { ...spot, answer, echo, options, ask: askAloud(lines, { ...spot, echo }, options) };
  });

  const { lines: _authored, pictures: _names, ...rest } = source;
  return { ...rest, illustrationKey: `poem-${source.id}`, audioKey: `poems/${source.id}`, lines, gaps };
}

export const POEMS: readonly Poem[] = POEM_SOURCES.map(buildPoem);

/** The bed to open first. Without a known age, start with the shortest poems. */
export function getRecommendedPoemBand(ageYears: number | undefined): AgeBand {
  if (ageYears === undefined || ageYears < 4) return '3-4';
  return ageYears < 5 ? '4-5' : '5-6';
}

export function poemsInBand(band: AgeBand): Poem[] {
  return POEMS.filter((poem) => poem.band === band);
}

export function findPoemById(id: string): Poem | undefined {
  return POEMS.find((poem) => poem.id === id);
}

/** Everything the teacher records for a poem: the poem, its questions, how to play it, what to talk about. */
export function poemClips(poem: Poem): PoemClip[] {
  return [
    { key: poem.audioKey, lines: poem.lines.map((line) => line.text) },
    ...poem.gaps.map((gap, i) => ({ key: `${poem.audioKey}-gap-${i + 1}`, lines: gap.ask })),
    { key: `${poem.audioKey}-play`, lines: [poem.play] },
    { key: `${poem.audioKey}-talk`, lines: [poem.talk] },
  ];
}
