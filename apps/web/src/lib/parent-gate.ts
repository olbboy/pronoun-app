/**
 * Parent gate challenge: three digits written out as Vietnamese words ("bảy · hai · chín") that
 * the adult types on an on-screen keypad. A child of 3–6 who cannot read yet cannot pass it, and
 * unlike mental arithmetic it costs a parent about two seconds.
 */
export const DIGIT_WORDS_VI = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
] as const;

export const GATE_LENGTH = 3;

export interface GateChallenge {
  digits: number[];
  words: string[];
}

export type GateResult = 'incomplete' | 'correct' | 'wrong';

export function createGateChallenge(random: () => number = Math.random): GateChallenge {
  const next = () => Math.min(9, Math.floor(random() * 10));
  const digits = Array.from({ length: GATE_LENGTH }, next);
  // Three identical digits could be passed by mashing a single key.
  let guard = 0;
  while (new Set(digits).size === 1 && guard < 20) {
    digits[GATE_LENGTH - 1] = next();
    guard += 1;
  }
  if (new Set(digits).size === 1) {
    digits[GATE_LENGTH - 1] = (digits[0]! + 1) % 10;
  }
  return { digits, words: digits.map((d) => DIGIT_WORDS_VI[d]!) };
}

export function checkGateAnswer(challenge: GateChallenge, entered: readonly number[]): GateResult {
  if (entered.length < challenge.digits.length) return 'incomplete';
  return challenge.digits.every((d, i) => entered[i] === d) ? 'correct' : 'wrong';
}
