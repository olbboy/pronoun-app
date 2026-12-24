/** The three ways to play a poem. Each one finished ties a bow on the tail of its kite. */
export const POEM_WAYS = ['nghe', 'nhip', 'nho'] as const;
export type PoemWay = (typeof POEM_WAYS)[number];
export type PoemProgress = Record<string, PoemWay[]>;

export function finishWay(progress: PoemProgress, poemId: string, way: PoemWay): PoemProgress {
  const done = progress[poemId] ?? [];
  return done.includes(way) ? progress : { ...progress, [poemId]: [...done, way] };
}

/** A kite flies high, with a golden rim, once all three bows are tied. */
export function isFlying(progress: PoemProgress, poemId: string): boolean {
  return (progress[poemId]?.length ?? 0) >= POEM_WAYS.length;
}

/** The poem to offer today: the same one all day, and one the child has not finished if there is any. */
export function poemOfTheDay<T extends { id: string }>(poems: readonly T[], progress: PoemProgress, date: Date): T {
  const open = poems.filter((poem) => !isFlying(progress, poem.id));
  const from = open.length > 0 ? open : poems;
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
  return from[day % from.length]!;
}

/** Which line and tiếng the voice has reached, from the start and end of each line in the recording. */
export function followVoice(
  timings: ReadonlyArray<{ number: number; start: number; end: number }>,
  wordCounts: readonly number[],
  second: number
): { line: number; word: number } | null {
  let found: { line: number; word: number } | null = null;
  for (const { number, start, end } of timings) {
    const count = wordCounts[number - 1];
    if (count === undefined || second < start) continue;
    const part = Math.min(0.999, (second - start) / Math.max(0.01, end - start));
    found = { line: number - 1, word: Math.floor(part * count) };
  }
  return found;
}
