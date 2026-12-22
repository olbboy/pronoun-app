import { describe, expect, it } from 'vitest';
import { checkGateAnswer, createGateChallenge } from '../src/lib/parent-gate';

/** Deterministic stand-in for Math.random that replays the given values. */
function sequence(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length]!;
}

describe('parent gate — spelled-out number challenge', () => {
  it('asks for three digits and spells each one in Vietnamese words', () => {
    const challenge = createGateChallenge(sequence([0.75, 0.25, 0.95]));
    expect(challenge.digits).toEqual([7, 2, 9]);
    expect(challenge.words).toEqual(['bảy', 'hai', 'chín']);
  });

  it('never repeats the same digit three times, so mashing one key cannot pass', () => {
    const challenge = createGateChallenge(sequence([0.5, 0.5, 0.5, 0.15]));
    expect(new Set(challenge.digits).size).toBeGreaterThan(1);
    expect(challenge.digits).toHaveLength(3);
  });

  it('reports incomplete until every digit has been entered', () => {
    const challenge = createGateChallenge(sequence([0.75, 0.25, 0.95]));
    expect(checkGateAnswer(challenge, [])).toBe('incomplete');
    expect(checkGateAnswer(challenge, [7, 2])).toBe('incomplete');
  });

  it('accepts the exact digits in order and rejects anything else', () => {
    const challenge = createGateChallenge(sequence([0.75, 0.25, 0.95]));
    expect(checkGateAnswer(challenge, [7, 2, 9])).toBe('correct');
    expect(checkGateAnswer(challenge, [9, 2, 7])).toBe('wrong');
    expect(checkGateAnswer(challenge, [7, 2, 8])).toBe('wrong');
  });
});
