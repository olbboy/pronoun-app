import { describe, expect, it } from 'vitest';
import { finishWay, followVoice, isFlying, poemOfTheDay } from '../src/lib/poem-progress';

describe('Đồng Thơ — nơ trên đuôi diều', () => {
  it('ties one bow per way, once, and lets the kite fly at three', () => {
    let progress = finishWay({}, 'keo-cua', 'nghe');
    progress = finishWay(progress, 'keo-cua', 'nghe');
    expect(progress).toEqual({ 'keo-cua': ['nghe'] });
    expect(isFlying(progress, 'keo-cua')).toBe(false);
    progress = finishWay(finishWay(progress, 'keo-cua', 'nho'), 'keo-cua', 'nhip');
    expect(isFlying(progress, 'keo-cua')).toBe(true);
    expect(isFlying(progress, 'nu-na')).toBe(false);
  });

  it('offers one poem all day, a different one tomorrow, and skips finished ones', () => {
    const poems = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const morning = poemOfTheDay(poems, {}, new Date(2026, 11, 24, 0, 5));
    const night = poemOfTheDay(poems, {}, new Date(2026, 11, 24, 23, 55));
    const tomorrow = poemOfTheDay(poems, {}, new Date(2026, 11, 25, 7, 0));
    expect(night).toBe(morning);
    expect(tomorrow).not.toBe(morning);
    const done = { a: ['nghe', 'nhip', 'nho'] as const, c: ['nghe', 'nhip', 'nho'] as const };
    expect(poemOfTheDay(poems, { a: [...done.a], c: [...done.c] }, new Date(2026, 11, 24)).id).toBe('b');
  });

  it('points at the tiếng being read, and stays on the last one in the pause between lines', () => {
    const timings = [{ number: 1, start: 0.1, end: 1.1 }, { number: 2, start: 1.5, end: 2.5 }];
    expect(followVoice(timings, [4, 4], 0)).toBeNull();
    expect(followVoice(timings, [4, 4], 0.15)).toEqual({ line: 0, word: 0 });
    expect(followVoice(timings, [4, 4], 0.65)).toEqual({ line: 0, word: 2 });
    expect(followVoice(timings, [4, 4], 1.3)).toEqual({ line: 0, word: 3 });
    expect(followVoice(timings, [4, 4], 1.6)).toEqual({ line: 1, word: 0 });
  });
});
