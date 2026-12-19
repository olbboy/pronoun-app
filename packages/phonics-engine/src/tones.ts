import type { ToneEntry, ToneId } from './types.ts';

export const TONE_ORDER: readonly ToneId[] = ['ngang', 'huyen', 'sac', 'hoi', 'nga', 'nang'] as const;

const TONE_GROUPS: ReadonlyArray<readonly [string, string, string, string, string, string]> = [
  ['a', 'à', 'á', 'ả', 'ã', 'ạ'],
  ['ă', 'ằ', 'ắ', 'ẳ', 'ẵ', 'ặ'],
  ['â', 'ầ', 'ấ', 'ẩ', 'ẫ', 'ậ'],
  ['e', 'è', 'é', 'ẻ', 'ẽ', 'ẹ'],
  ['ê', 'ề', 'ế', 'ể', 'ễ', 'ệ'],
  ['i', 'ì', 'í', 'ỉ', 'ĩ', 'ị'],
  ['o', 'ò', 'ó', 'ỏ', 'õ', 'ọ'],
  ['ô', 'ồ', 'ố', 'ổ', 'ỗ', 'ộ'],
  ['ơ', 'ờ', 'ớ', 'ở', 'ỡ', 'ợ'],
  ['u', 'ù', 'ú', 'ủ', 'ũ', 'ụ'],
  ['ư', 'ừ', 'ứ', 'ử', 'ữ', 'ự'],
  ['y', 'ỳ', 'ý', 'ỷ', 'ỹ', 'ỵ'],
];

export const VOWEL_TO_TONES: Record<string, Record<ToneId, string>> = {};
export const CHAR_TO_BASE_AND_TONE: Record<string, { base: string; tone: ToneId }> = {};

for (const row of TONE_GROUPS) {
  const base = row[0];
  VOWEL_TO_TONES[base] = {
    ngang: row[0],
    huyen: row[1],
    sac: row[2],
    hoi: row[3],
    nga: row[4],
    nang: row[5],
  };
  TONE_ORDER.forEach((tone, idx) => {
    const ch = row[idx];
    if (ch) {
      CHAR_TO_BASE_AND_TONE[ch] = { base, tone };
    }
  });
}

export const TONE_CATALOG: readonly ToneEntry[] = [
  {
    id: 'ngang',
    name: 'Thanh ngang',
    shortName: 'Không dấu',
    symbol: '—',
    spokenName: 'thanh ngang',
    metaphor: 'Con đường thẳng phẳng lì',
    kidAction: 'Đọc đều giọng, nhẹ nhàng đi thẳng',
    exampleSyllable: 'ba',
    contourPath: 'M 10 30 L 90 30',
    pitchHz: [330, 330, 330],
  },
  {
    id: 'huyen',
    name: 'Dấu huyền',
    shortName: 'Huyền',
    symbol: '`',
    spokenName: 'huyền',
    metaphor: 'Cầu trượt xuống dốc êm ái',
    kidAction: 'Xuống giọng thật êm như trượt cầu trượt',
    exampleSyllable: 'bà',
    contourPath: 'M 10 18 Q 50 32 90 46',
    pitchHz: [330, 294, 247],
  },
  {
    id: 'sac',
    name: 'Dấu sắc',
    shortName: 'Sắc',
    symbol: '´',
    spokenName: 'sắc',
    metaphor: 'Tên lửa bay vút lên cao',
    kidAction: 'Lên giọng nhanh và rõ như tên lửa bay',
    exampleSyllable: 'bá',
    contourPath: 'M 10 44 Q 50 30 90 12',
    pitchHz: [311, 392, 494],
  },
  {
    id: 'hoi',
    name: 'Dấu hỏi',
    shortName: 'Hỏi',
    symbol: 'ˀ',
    spokenName: 'hỏi',
    metaphor: 'Thung lũng võng xuống rồi vút nhẹ',
    kidAction: 'Hạ giọng sâu rồi nhấc nhẹ lên nhé',
    exampleSyllable: 'bả',
    contourPath: 'M 10 26 Q 48 52 90 22',
    pitchHz: [311, 220, 294],
  },
  {
    id: 'nga',
    name: 'Dấu ngã',
    shortName: 'Ngã',
    symbol: '~',
    spokenName: 'ngã',
    metaphor: 'Sóng biển nhấp nhô vươn lên',
    kidAction: 'Ngắt nhẹ rồi vút cao lên như sóng nhỏ',
    exampleSyllable: 'bã',
    contourPath: 'M 10 34 Q 32 48 52 30 T 90 10',
    pitchHz: [294, 262, 466],
  },
  {
    id: 'nang',
    name: 'Dấu nặng',
    shortName: 'Nặng',
    symbol: '.',
    spokenName: 'nặng',
    metaphor: 'Hạt mưa rơi gọn xuống lá',
    kidAction: 'Hạ giọng thật thấp và dừng gọn lại',
    exampleSyllable: 'bạ',
    contourPath: 'M 10 24 Q 42 46 66 52',
    pitchHz: [294, 220, 185],
  },
] as const;

export const CHECKED_CODAS = ['ch', 'c', 'p', 't'] as const;

export function isCheckedToken(toneless: string): boolean {
  const lower = toneless.normalize('NFC').trim().toLowerCase();
  return CHECKED_CODAS.some((ending) => lower.endsWith(ending));
}

export function stripTone(word: string): { base: string; tone: ToneId } {
  const normalized = word.normalize('NFC').trim().toLowerCase();
  let tone: ToneId = 'ngang';
  let base = '';
  for (const ch of normalized) {
    const found = CHAR_TO_BASE_AND_TONE[ch];
    if (found) {
      if (found.tone !== 'ngang') {
        tone = found.tone;
      }
      base += found.base;
    } else {
      base += ch;
    }
  }
  return { base, tone };
}

/**
 * Places a Vietnamese tone mark on a toneless syllable following modern SGK GDPT 2018 rules:
 * - Diacritic vowels (ê, ô, ơ, ă, â, ư) take priority when paired with plain vowels,
 *   except in diphthongs iê/yê/uô/ươ where the 2nd vowel always carries the tone.
 * - Modern SGK glide rules: oa, oe, uy place tone on the 2nd vowel (hòa, khỏe, thủy).
 * - Preserves `qu` and `gi` orthographic heads so tone never lands on the `u` of `qu` or `i` of `gi` when followed by another vowel.
 */
export function applyToneToSyllable(tonelessSyllable: string, tone: ToneId): string {
  const clean = stripTone(tonelessSyllable).base;
  if (tone === 'ngang' || !clean) {
    return clean;
  }

  const chars = [...clean];

  // Determine vowel indices eligible to carry the tone (skip onset `gi` 'i' and `qu` 'u' when other vowels exist)
  const allVowelIndices: number[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch && ch in VOWEL_TO_TONES) {
      allVowelIndices.push(i);
    }
  }
  if (allVowelIndices.length === 0) return clean;

  let eligible = allVowelIndices.filter((idx) => {
    if (idx === 1 && chars[0] === 'q' && chars[1] === 'u' && allVowelIndices.length > 1) {
      return false;
    }
    if (idx === 1 && chars[0] === 'g' && chars[1] === 'i' && allVowelIndices.length > 1) {
      return false;
    }
    return true;
  });
  if (eligible.length === 0) eligible = allVowelIndices;

  let targetIndex = eligible[0]!;

  if (eligible.length === 1) {
    targetIndex = eligible[0]!;
  } else {
    // Check for explicit diacritic nucleus vowels (ê, ơ, ô, ă, â, ư) — pick the LAST one in diphthongs like ươ, iê, uô
    const markedNucleus = eligible.filter((idx) => {
      const ch = chars[idx];
      return ch === 'ê' || ch === 'ơ' || ch === 'ô' || ch === 'ă' || ch === 'â';
    });

    if (markedNucleus.length > 0) {
      targetIndex = markedNucleus[markedNucleus.length - 1]!;
    } else if (eligible.length === 2) {
      const first = chars[eligible[0]!]!;
      const second = chars[eligible[1]!]!;
      const pair = first + second;
      const lastVowelIdx = eligible[eligible.length - 1]!;
      const hasFinalConsonant = lastVowelIdx < chars.length - 1;

      // Modern SGK glide placement: oa, oe, uy place tone on 2nd vowel (hòa, khỏe, thủy)
      if (pair === 'oa' || pair === 'oe' || pair === 'uy') {
        targetIndex = eligible[1]!;
      } else if (hasFinalConsonant) {
        // Closed syllable with 2 vowels (e.g., uan, oan) -> 2nd vowel
        targetIndex = eligible[1]!;
      } else {
        // Open syllable with off-glide (ai, ao, au, ay, eo, ia, oi, ua, ui, ưa, ưi, ưu, iu) -> 1st vowel
        targetIndex = eligible[0]!;
      }
    } else {
      // 3-vowel clusters (oai, uya, uyê, ươi, uôi, iêu, ươu) -> middle vowel
      targetIndex = eligible[1]!;
    }
  }

  const baseVowel = chars[targetIndex];
  if (baseVowel && VOWEL_TO_TONES[baseVowel]) {
    chars[targetIndex] = VOWEL_TO_TONES[baseVowel][tone];
  }
  return chars.join('');
}

export function addSacToCheckedToken(toneless: string): string {
  const clean = stripTone(toneless).base;
  if (!isCheckedToken(clean)) return clean;
  return applyToneToSyllable(clean, 'sac');
}
