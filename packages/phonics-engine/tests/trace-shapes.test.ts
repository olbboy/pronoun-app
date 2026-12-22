import { describe, expect, it } from 'vitest';
import { LETTER_CATALOG } from '../src';

/** Where one stroke of a letter starts, ends and reaches lowest, control points included. */
function stroke(letter: string, index: number) {
  const path = LETTER_CATALOG.find((item) => item.letter === letter)?.traceStrokes[index];
  if (!path) throw new Error(`${letter} has no stroke ${index}`);
  const numbers = (path.match(/-?[\d.]+/g) ?? []).map(Number);
  const xs = numbers.filter((_, i) => i % 2 === 0);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  return {
    startX: xs.at(0) ?? NaN,
    endX: xs.at(-1) ?? NaN,
    endY: ys.at(-1) ?? NaN,
    lowest: Math.max(...ys),
    xs,
  };
}

// A child traces the shape the app shows in print (Playpen Sans), not another form of the letter.
describe('letters to trace have the shape shown in print', () => {
  it.each(['a', 'ă', 'â'])('%s ends in a hook to the right of its stem', (letter) => {
    const stem = stroke(letter, 1);
    expect(stem.endX).toBeGreaterThan(stem.startX + 6);
    expect(stem.endY).toBeLessThan(stem.lowest);
  });

  it('l is one straight stem', () => {
    expect(new Set(stroke('l', 0).xs).size).toBe(1);
  });

  it('k lifts at the end of its leg', () => {
    const leg = stroke('k', 1);
    expect(leg.endY).toBeLessThan(leg.lowest);
  });

  it('y is a bowl and a stem whose tail turns left below the line', () => {
    const bowl = stroke('y', 0);
    const stem = stroke('y', 1);
    expect(bowl.endY).toBeLessThan(bowl.lowest);
    expect(stem.endX).toBeLessThan(stem.startX);
    expect(stem.lowest).toBeGreaterThan(bowl.lowest);
  });
});
