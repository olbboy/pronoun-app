import { describe, expect, it } from 'vitest';
import {
  OLD_POEM_BOOKS,
  POEMS,
  POEM_BEDS,
  findPoemById,
  getRecommendedPoemBand,
  poemClips,
  poemsInBand,
  rhymes,
  type AgeBand,
  type Poem,
} from '../src/index.ts';

const spoken = (poem: Poem) => poem.lines.map((line) => line.words.map((w) => w.said).join(' '));

describe('Đồng Thơ — gieo vần', () => {
  it('hears the rhymes that đồng dao is built on, whatever the tone', () => {
    // Pairs taken from the folk texts themselves.
    for (const [a, b] of [['dẻ', 'trẻ'], ['học', 'cóc'], ['xụp', 'thụp'], ['thua', 'vua'], ['cha', 'nhà'], ['bếp', 'nếp']] as const) {
      expect(rhymes(a, b), `${a} – ${b}`).toBe(true);
    }
  });

  it('lets a rounded tiếng rhyme with a plain one, as "về quê / cho dê" does', () => {
    expect(rhymes('quê', 'dê')).toBe(true);
    expect(rhymes('khỏe', 'xẻ')).toBe(true);
    expect(rhymes('hoa', 'nhà')).toBe(true);
  });

  it('does not mistake "ua" or near misses for a rhyme, nor a tiếng for its own rhyme', () => {
    expect(rhymes('thua', 'nhà')).toBe(false);
    expect(rhymes('chăn', 'răng')).toBe(false);
    expect(rhymes('đồng', 'trong')).toBe(false);
    expect(rhymes('nhà', 'nhà')).toBe(false);
  });
});

describe('Đồng Thơ — ba luống tuổi', () => {
  it('names the beds after the three kindergarten classes', () => {
    expect(POEM_BEDS.map((bed) => [bed.band, bed.name])).toEqual([
      ['3-4', 'Mầm'],
      ['4-5', 'Chồi'],
      ['5-6', 'Lá'],
    ]);
  });

  it('opens the bed that fits the child, and the easiest one when the age is unknown', () => {
    expect([3, 4, 5, 6, undefined].map(getRecommendedPoemBand)).toEqual(['3-4', '4-5', '5-6', '5-6', '3-4']);
  });

  it('has eight poems for each age, all found by id', () => {
    for (const { band } of POEM_BEDS) expect(poemsInBand(band)).toHaveLength(8);
    expect(new Set(POEMS.map((p) => p.id)).size).toBe(24);
    expect(findPoemById('thang-bom')?.band).toBe('5-6');
    expect(findPoemById('khong-co')).toBeUndefined();
  });

  it('keeps every poem within what a child of that age can hold in memory', () => {
    const limits: Record<AgeBand, { lines: number; words: number; choices: number }> = {
      '3-4': { lines: 10, words: 4, choices: 2 },
      '4-5': { lines: 12, words: 8, choices: 3 },
      '5-6': { lines: 14, words: 8, choices: 3 },
    };
    for (const poem of POEMS) {
      const limit = limits[poem.band];
      expect(poem.lines.length, poem.id).toBeLessThanOrEqual(limit.lines);
      for (const line of poem.lines) expect(line.words.length, `${poem.id}: ${line.text}`).toBeLessThanOrEqual(limit.words);
      for (const gap of poem.gaps) expect(gap.options, `${poem.id}: ${gap.answer}`).toHaveLength(limit.choices);
    }
  });
});

describe('Đồng Thơ — chữ, nhịp và tiếng trốn', () => {
  it('reads "Dung dăng dung dẻ" the way it is printed', () => {
    expect(spoken(findPoemById('dung-dang')!)).toEqual([
      'dung dăng dung dẻ', 'dắt trẻ đi chơi', 'đến ngõ nhà trời', 'lạy cậu lạy mợ', 'cho cháu về quê',
      'cho dê đi học', 'cho cóc ở nhà', 'cho gà bới bếp', 'xì xà xì xụp', 'ngồi thụp xuống đây',
    ]);
    expect(findPoemById('dung-dang')!.lines[0]!.text).toBe('Dung dăng dung dẻ,');
  });

  it('beats lục bát in twos and "Mưa tí tách" in one and two', () => {
    expect(findPoemById('trong-dam')!.lines.slice(0, 2).map((l) => l.beats)).toEqual([[2, 2, 2], [2, 2, 2, 2]]);
    expect(findPoemById('mua-ti-tach')!.lines.every((l) => l.beats.join() === '1,2')).toBe(true);
  });

  it('has a beat for every tiếng', () => {
    for (const poem of POEMS) {
      for (const line of poem.lines) {
        expect(line.beats.reduce((a, b) => a + b, 0), `${poem.id}: ${line.text}`).toBe(line.words.length);
        expect(Math.max(...line.beats), `${poem.id}: ${line.text}`).toBeLessThanOrEqual(4);
      }
    }
  });

  it('hides "dê" after "về quê" and offers it beside a tiếng that does not rhyme', () => {
    const poem = findPoemById('dung-dang')!;
    const gap = poem.gaps.find((g) => g.answer === 'dê')!;
    expect(poem.lines[gap.echo.line]!.words[gap.echo.word]!.said).toBe('quê');
    expect(gap.options).toContain('dê');
  });

  it('can always be solved by ear: only the answer rhymes with the tiếng before it', () => {
    for (const poem of POEMS) {
      expect(poem.gaps.length, poem.id).toBeGreaterThanOrEqual(2);
      for (const gap of poem.gaps) {
        const echo = poem.lines[gap.echo.line]!.words[gap.echo.word]!.said;
        const before = gap.echo.line < gap.line || (gap.echo.line === gap.line && gap.echo.word < gap.word);
        expect(before, `${poem.id}: ${gap.answer}`).toBe(true);
        expect(poem.lines[gap.line]!.words[gap.word]!.said).toBe(gap.answer);
        expect(new Set(gap.options).size).toBe(gap.options.length);
        expect(gap.options.filter((o) => o === gap.answer || rhymes(o, echo)), `${poem.id}: ${gap.answer}`).toEqual([gap.answer]);
      }
    }
  });

  it('hears "đầy" and "cay" as a rhyme, as lục bát does, so neither is a wrong choice for the other', () => {
    expect(rhymes('đầy', 'cay')).toBe(true);
    const poem = findPoemById('cay-dong')!;
    const gap = poem.gaps.find((g) => g.answer === 'cay')!;
    expect(poem.lines[gap.echo.line]!.words[gap.echo.word]!.said).toBe('đầy');
  });

  it('never offers a lone vowel: "o" by ear is the name of a letter, not a tiếng of the poem', () => {
    for (const poem of POEMS) for (const gap of poem.gaps) for (const o of gap.options) expect(o.length, `${poem.id}: ${o}`).toBeGreaterThan(1);
  });

  it('says where the heroes stand in each painting, so a low frame never cuts off a face', () => {
    for (const poem of POEMS) expect(poem.artFocus > 0 && poem.artFocus < 1, poem.id).toBe(true);
  });

  it('gives every line a small picture, so a child who cannot read can follow by eye', () => {
    expect(findPoemById('dung-dang')!.lines[5]).toMatchObject({ text: 'Cho dê đi học,', picture: 'mini/con-de' });
    for (const poem of POEMS) for (const line of poem.lines) expect(line.picture, `${poem.id}: ${line.text}`).toMatch(/^mini\/[a-z-]+$/);
  });

  it('adds one instrument with each age: drum, then wood block, then a gong on the last beat', () => {
    expect(findPoemById('dung-dang')!.lines[0]!.strokes).toEqual(['trong', 'trong']);
    expect(findPoemById('con-meo')!.lines[1]!.strokes).toEqual(['trong', 'mo', 'trong', 'mo']);
    expect(findPoemById('trong-dam')!.lines[0]!.strokes).toEqual(['trong', 'mo', 'thanh-la']);
    for (const poem of POEMS) for (const line of poem.lines) expect(line.strokes, `${poem.id}: ${line.text}`).toHaveLength(line.beats.length);
  });

  it('hides tiếng in a place that belongs to the poem, not in the same place in all of them', () => {
    expect(findPoemById('trong-dam')!.hideout).toBe('la-sen');
    for (const bed of POEM_BEDS) expect(new Set(poemsInBand(bed.band).map((p) => p.hideout)).size, bed.name).toBeGreaterThanOrEqual(4);
  });

  it('asks aloud, so a child who cannot read yet can still answer', () => {
    const gap = findPoemById('dung-dang')!.gaps.find((g) => g.answer === 'dê')!;
    const other = gap.options.find((o) => o !== 'dê')!;
    expect(gap.ask[0]).toBe('Cho cháu về quê, cho… gì nhỉ?');
    expect(gap.ask.slice(1).join(' ')).toBe(gap.options[0] === 'dê' ? `dê, hay là ${other}?` : `${other}, hay là dê?`);
  });

  it('lists every sentence the teacher has to record, each under its own key', () => {
    const clips = POEMS.flatMap(poemClips);
    expect(new Set(clips.map((c) => c.key)).size).toBe(clips.length);
    const own = poemClips(findPoemById('dung-dang')!);
    expect(own.map((c) => c.key)).toEqual([
      'poems/dung-dang', 'poems/dung-dang-gap-1', 'poems/dung-dang-gap-2', 'poems/dung-dang-gap-3',
      'poems/dung-dang-play', 'poems/dung-dang-talk',
    ]);
    expect(own[0]!.lines).toHaveLength(10);
  });

  it('does not put the answer in the same place every time', () => {
    const places = POEMS.filter((p) => p.band !== '3-4').flatMap((p) => p.gaps.map((g) => g.options.indexOf(g.answer)));
    for (const place of [0, 1, 2]) expect(places.filter((p) => p === place).length / places.length).toBeGreaterThan(0.2);
  });
});

describe('Đồng Thơ — an toàn', () => {
  it('has no family game that pulls a small child by the hands, drops fast while holding on, or leans out of a balcony', () => {
    for (const poem of POEMS) {
      if (/thật nhanh/.test(poem.play)) expect(poem.play, poem.id).not.toMatch(/nắm tay nhau/);
      expect(poem.play, poem.id).not.toMatch(/ban công|nắm hai tay bé|kéo một lần/);
    }
  });
});

describe('Đồng Thơ — xuất xứ', () => {
  it('says where every poem comes from, and names a printed source for the folk ones', () => {
    for (const poem of POEMS) {
      if (poem.origin === 'new') expect(poem.source, poem.id).toBe('Thơ mới của Vần Vui');
      else expect(poem.source, poem.id).toMatch(/^(Đồng dao|Ca dao)/);
      expect(poem.play.length, poem.id).toBeGreaterThan(20);
      expect(poem.talk, poem.id).toMatch(/\?$/);
    }
  });

  it('lists the 49 old books with their authors, for parents to look up', () => {
    expect(OLD_POEM_BOOKS).toHaveLength(49);
    expect(OLD_POEM_BOOKS).toContainEqual({ title: 'Ông và cháu', author: 'Tú Mỡ', publisher: 'NXB Kim Đồng', year: 1975 });
    for (const book of OLD_POEM_BOOKS) {
      expect(book.title).not.toMatch(/\(|Tập thơ/);
      expect(book.year).toBeGreaterThanOrEqual(1968);
      expect(book.year).toBeLessThanOrEqual(2003);
    }
  });
});
