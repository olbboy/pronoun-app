import { spellRime } from './speller.ts';
import type { RimeCodaGroup, RimeEntry } from './types.ts';

interface RimeSeed {
  rime: string;
  family: RimeEntry['family'];
  stage: number;
  exampleWord: string;
  isRare?: boolean;
  sampleSentence?: string;
}

const TAP2_CODA_ENDINGS = ['nh', 'ch', 'ng'] as const;

function resolveRimeVolume(seed: RimeSeed): 1 | 2 {
  if (seed.isRare) return 2;
  if (seed.family === 'diphthong' || seed.family === 'glide') return 2;
  if (seed.family === 'coda' && TAP2_CODA_ENDINGS.some((end) => seed.rime.endsWith(end))) {
    return 2;
  }
  return 1;
}

function resolveCodaGroup(seed: RimeSeed, isChecked: boolean): RimeCodaGroup {
  if (seed.isRare) return 'rare';
  if (seed.family === 'simple') return 'simple';
  if (seed.family === 'diphthong') return 'diphthong';
  if (seed.family === 'glide') return 'glide';
  if (isChecked) return 'checked';
  if (seed.rime.endsWith('ng') || seed.rime.endsWith('nh')) return 'nasal_ngnh';
  if (seed.rime.endsWith('n') || seed.rime.endsWith('m')) return 'nasal_nm';
  return 'offglide';
}

const RIME_SEEDS: readonly RimeSeed[] = [
  // Simple vowels (Stage 1-2)
  { rime: 'a', family: 'simple', stage: 1, exampleWord: 'cá' },
  { rime: 'o', family: 'simple', stage: 1, exampleWord: 'bò' },
  { rime: 'ô', family: 'simple', stage: 1, exampleWord: 'cô' },
  { rime: 'ơ', family: 'simple', stage: 1, exampleWord: 'cờ' },
  { rime: 'e', family: 'simple', stage: 1, exampleWord: 'bé' },
  { rime: 'ê', family: 'simple', stage: 1, exampleWord: 'dế' },
  { rime: 'i', family: 'simple', stage: 2, exampleWord: 'bi' },
  { rime: 'u', family: 'simple', stage: 2, exampleWord: 'củ' },
  { rime: 'ư', family: 'simple', stage: 2, exampleWord: 'sư' },
  // Single vowel + coda/off-glide (Stage 4)
  { rime: 'ai', family: 'coda', stage: 4, exampleWord: 'mai' },
  { rime: 'ao', family: 'coda', stage: 4, exampleWord: 'sao' },
  { rime: 'au', family: 'coda', stage: 4, exampleWord: 'rau' },
  { rime: 'ay', family: 'coda', stage: 4, exampleWord: 'tay' },
  { rime: 'am', family: 'coda', stage: 4, exampleWord: 'cam' },
  { rime: 'an', family: 'coda', stage: 4, exampleWord: 'bàn' },
  { rime: 'ang', family: 'coda', stage: 4, exampleWord: 'bảng' },
  { rime: 'anh', family: 'coda', stage: 4, exampleWord: 'bánh' },
  { rime: 'ac', family: 'coda', stage: 4, exampleWord: 'bác' },
  { rime: 'ach', family: 'coda', stage: 4, exampleWord: 'sách' },
  { rime: 'ap', family: 'coda', stage: 4, exampleWord: 'sáp' },
  { rime: 'at', family: 'coda', stage: 4, exampleWord: 'hát' },
  { rime: 'ăm', family: 'coda', stage: 4, exampleWord: 'năm' },
  { rime: 'ăn', family: 'coda', stage: 4, exampleWord: 'ăn' },
  { rime: 'ăng', family: 'coda', stage: 4, exampleWord: 'trăng' },
  { rime: 'ăc', family: 'coda', stage: 4, exampleWord: 'sắc' },
  { rime: 'ăp', family: 'coda', stage: 4, exampleWord: 'cặp' },
  { rime: 'ăt', family: 'coda', stage: 4, exampleWord: 'mắt' },
  { rime: 'âu', family: 'coda', stage: 4, exampleWord: 'cầu' },
  { rime: 'ây', family: 'coda', stage: 4, exampleWord: 'cây' },
  { rime: 'âm', family: 'coda', stage: 4, exampleWord: 'nấm' },
  { rime: 'ân', family: 'coda', stage: 4, exampleWord: 'chân' },
  { rime: 'âng', family: 'coda', stage: 4, exampleWord: 'tầng' },
  { rime: 'âc', family: 'coda', stage: 4, exampleWord: 'bậc' },
  { rime: 'âp', family: 'coda', stage: 4, exampleWord: 'tập' },
  { rime: 'ât', family: 'coda', stage: 4, exampleWord: 'đất' },
  { rime: 'eo', family: 'coda', stage: 4, exampleWord: 'mèo' },
  { rime: 'em', family: 'coda', stage: 4, exampleWord: 'kem' },
  { rime: 'en', family: 'coda', stage: 4, exampleWord: 'đèn' },
  { rime: 'eng', family: 'coda', stage: 4, exampleWord: 'xẻng' },
  { rime: 'ep', family: 'coda', stage: 4, exampleWord: 'dép' },
  { rime: 'et', family: 'coda', stage: 4, exampleWord: 'vẹt' },
  { rime: 'êu', family: 'coda', stage: 4, exampleWord: 'kêu' },
  { rime: 'êm', family: 'coda', stage: 4, exampleWord: 'đêm' },
  { rime: 'ên', family: 'coda', stage: 4, exampleWord: 'nến' },
  { rime: 'ênh', family: 'coda', stage: 4, exampleWord: 'kênh' },
  { rime: 'êch', family: 'coda', stage: 4, exampleWord: 'ếch' },
  { rime: 'êp', family: 'coda', stage: 4, exampleWord: 'bếp' },
  { rime: 'êt', family: 'coda', stage: 4, exampleWord: 'tết' },
  { rime: 'iu', family: 'coda', stage: 4, exampleWord: 'rìu' },
  { rime: 'im', family: 'coda', stage: 4, exampleWord: 'chim' },
  { rime: 'in', family: 'coda', stage: 4, exampleWord: 'pin' },
  { rime: 'inh', family: 'coda', stage: 4, exampleWord: 'xinh' },
  { rime: 'ich', family: 'coda', stage: 4, exampleWord: 'lịch' },
  { rime: 'ip', family: 'coda', stage: 4, exampleWord: 'nhịp' },
  { rime: 'it', family: 'coda', stage: 4, exampleWord: 'vịt' },
  { rime: 'oi', family: 'coda', stage: 4, exampleWord: 'voi' },
  { rime: 'om', family: 'coda', stage: 4, exampleWord: 'đom' },
  { rime: 'on', family: 'coda', stage: 4, exampleWord: 'con' },
  { rime: 'ong', family: 'coda', stage: 4, exampleWord: 'ong' },
  { rime: 'oc', family: 'coda', stage: 4, exampleWord: 'sóc' },
  { rime: 'op', family: 'coda', stage: 4, exampleWord: 'cọp' },
  { rime: 'ot', family: 'coda', stage: 4, exampleWord: 'ngọt' },
  { rime: 'ôi', family: 'coda', stage: 4, exampleWord: 'nồi' },
  { rime: 'ôm', family: 'coda', stage: 4, exampleWord: 'tôm' },
  { rime: 'ôn', family: 'coda', stage: 4, exampleWord: 'bốn' },
  { rime: 'ông', family: 'coda', stage: 4, exampleWord: 'hồng' },
  { rime: 'ôc', family: 'coda', stage: 4, exampleWord: 'ốc' },
  { rime: 'ôp', family: 'coda', stage: 4, exampleWord: 'hộp' },
  { rime: 'ôt', family: 'coda', stage: 4, exampleWord: 'cột' },
  { rime: 'ơi', family: 'coda', stage: 4, exampleWord: 'trời' },
  { rime: 'ơm', family: 'coda', stage: 4, exampleWord: 'cơm' },
  { rime: 'ơn', family: 'coda', stage: 4, exampleWord: 'sơn' },
  { rime: 'ơp', family: 'coda', stage: 4, exampleWord: 'lớp' },
  { rime: 'ơt', family: 'coda', stage: 4, exampleWord: 'ớt' },
  { rime: 'ui', family: 'coda', stage: 4, exampleWord: 'núi' },
  { rime: 'um', family: 'coda', stage: 4, exampleWord: 'chùm' },
  { rime: 'un', family: 'coda', stage: 4, exampleWord: 'cún' },
  { rime: 'ung', family: 'coda', stage: 4, exampleWord: 'thúng' },
  { rime: 'uc', family: 'coda', stage: 4, exampleWord: 'cúc' },
  { rime: 'up', family: 'coda', stage: 4, exampleWord: 'búp' },
  { rime: 'ut', family: 'coda', stage: 4, exampleWord: 'bút' },
  { rime: 'ưi', family: 'coda', stage: 4, exampleWord: 'gửi' },
  { rime: 'ưu', family: 'coda', stage: 4, exampleWord: 'cừu' },
  { rime: 'ưng', family: 'coda', stage: 4, exampleWord: 'rừng' },
  { rime: 'ưc', family: 'coda', stage: 4, exampleWord: 'mực' },
  { rime: 'ưt', family: 'coda', stage: 4, exampleWord: 'mứt' },
  // Diphthongs (Stage 5)
  { rime: 'ia', family: 'diphthong', stage: 5, exampleWord: 'mía' },
  { rime: 'iêu', family: 'diphthong', stage: 5, exampleWord: 'diều' },
  { rime: 'iêm', family: 'diphthong', stage: 5, exampleWord: 'kiếm' },
  { rime: 'iên', family: 'diphthong', stage: 5, exampleWord: 'kiến' },
  { rime: 'iêng', family: 'diphthong', stage: 5, exampleWord: 'giếng' },
  { rime: 'iêc', family: 'diphthong', stage: 5, exampleWord: 'chiếc' },
  { rime: 'iêp', family: 'diphthong', stage: 5, exampleWord: 'diệp' },
  { rime: 'iêt', family: 'diphthong', stage: 5, exampleWord: 'viết' },
  { rime: 'yên', family: 'diphthong', stage: 5, exampleWord: 'yến' },
  { rime: 'yêm', family: 'diphthong', stage: 5, exampleWord: 'yếm' },
  { rime: 'yêu', family: 'diphthong', stage: 5, exampleWord: 'yêu' },
  { rime: 'yêt', family: 'diphthong', stage: 5, exampleWord: 'yết' },
  { rime: 'yêng', family: 'diphthong', stage: 5, exampleWord: 'yểng' },
  { rime: 'ua', family: 'diphthong', stage: 5, exampleWord: 'cua' },
  { rime: 'uôi', family: 'diphthong', stage: 5, exampleWord: 'chuối' },
  { rime: 'uôm', family: 'diphthong', stage: 5, exampleWord: 'buồm' },
  { rime: 'uôn', family: 'diphthong', stage: 5, exampleWord: 'chuồn' },
  { rime: 'uông', family: 'diphthong', stage: 5, exampleWord: 'chuông' },
  { rime: 'uôc', family: 'diphthong', stage: 5, exampleWord: 'thuốc' },
  { rime: 'uôt', family: 'diphthong', stage: 5, exampleWord: 'chuột' },
  { rime: 'ưa', family: 'diphthong', stage: 5, exampleWord: 'mưa' },
  { rime: 'ươi', family: 'diphthong', stage: 5, exampleWord: 'bưởi' },
  { rime: 'ươu', family: 'diphthong', stage: 5, exampleWord: 'hươu' },
  { rime: 'ươm', family: 'diphthong', stage: 5, exampleWord: 'bướm' },
  { rime: 'ươn', family: 'diphthong', stage: 5, exampleWord: 'vườn' },
  { rime: 'ương', family: 'diphthong', stage: 5, exampleWord: 'trường' },
  { rime: 'ươc', family: 'diphthong', stage: 5, exampleWord: 'bước' },
  { rime: 'ươp', family: 'diphthong', stage: 5, exampleWord: 'mướp' },
  { rime: 'ươt', family: 'diphthong', stage: 5, exampleWord: 'lướt' },
  // Glides o/u (Stage 5)
  { rime: 'oa', family: 'glide', stage: 5, exampleWord: 'hoa' },
  { rime: 'oe', family: 'glide', stage: 5, exampleWord: 'khỏe' },
  { rime: 'oai', family: 'glide', stage: 5, exampleWord: 'xoài' },
  { rime: 'oan', family: 'glide', stage: 5, exampleWord: 'ngoan' },
  { rime: 'oac', family: 'glide', stage: 5, exampleWord: 'khoác' },
  { rime: 'oat', family: 'glide', stage: 5, exampleWord: 'hoạt' },
  { rime: 'oăn', family: 'glide', stage: 5, exampleWord: 'xoăn' },
  { rime: 'oăt', family: 'glide', stage: 5, exampleWord: 'thoắt' },
  { rime: 'oanh', family: 'glide', stage: 5, exampleWord: 'khoanh' },
  { rime: 'oach', family: 'glide', stage: 5, exampleWord: 'hoạch' },
  { rime: 'oang', family: 'glide', stage: 5, exampleWord: 'hoàng' },
  { rime: 'oăng', family: 'glide', stage: 5, exampleWord: 'hoẵng' },
  { rime: 'uê', family: 'glide', stage: 5, exampleWord: 'huệ' },
  { rime: 'uy', family: 'glide', stage: 5, exampleWord: 'thủy' },
  { rime: 'uơ', family: 'glide', stage: 5, exampleWord: 'huơ' },
  { rime: 'uân', family: 'glide', stage: 5, exampleWord: 'xuân' },
  { rime: 'uât', family: 'glide', stage: 5, exampleWord: 'luật' },
  { rime: 'uây', family: 'glide', stage: 5, exampleWord: 'khuấy' },
  { rime: 'uyên', family: 'glide', stage: 5, exampleWord: 'thuyền' },
  { rime: 'uyêt', family: 'glide', stage: 5, exampleWord: 'tuyết' },
  { rime: 'uya', family: 'glide', stage: 5, exampleWord: 'khuya', isRare: true, sampleSentence: 'Mẹ thức khuya vá áo.' },
  // SGK Tập 2 (1996) Bài 121 — Những vần ít dùng có o ở đầu (tr. 84–85)
  { rime: 'oay', family: 'glide', stage: 5, exampleWord: 'ngoáy', isRare: true, sampleSentence: 'Không nên viết ngoáy.' },
  { rime: 'oam', family: 'glide', stage: 5, exampleWord: 'ngoạm', isRare: true, sampleSentence: 'Cần cẩu ngoạm kiện hàng.' },
  { rime: 'oao', family: 'glide', stage: 5, exampleWord: 'ngoao', isRare: true, sampleSentence: 'Mèo kêu ngoao ngoao.' },
  { rime: 'oăc', family: 'glide', stage: 5, exampleWord: 'ngoắc', isRare: true, sampleSentence: 'Cái đầu ngúc ngoắc.' },
  { rime: 'oăm', family: 'glide', stage: 5, exampleWord: 'hoắm', isRare: true, sampleSentence: 'Giếng khoan sâu hoắm.' },
  { rime: 'oen', family: 'glide', stage: 5, exampleWord: 'nhoẻn', isRare: true, sampleSentence: 'Bé nhoẻn miệng cười.' },
  { rime: 'oeo', family: 'glide', stage: 5, exampleWord: 'ngoèo', isRare: true, sampleSentence: 'Con đường ngoằn ngoèo.' },
  { rime: 'oet', family: 'glide', stage: 5, exampleWord: 'xoẹt', isRare: true, sampleSentence: 'Máy cưa chạy xoèn xoẹt.' },
  { rime: 'oong', family: 'glide', stage: 5, exampleWord: 'goòng', isRare: true, sampleSentence: 'Xe goòng chở than.' },
  { rime: 'ooc', family: 'glide', stage: 5, exampleWord: 'soóc', isRare: true, sampleSentence: 'Bé mặc quần soóc.' },
  // SGK Tập 2 (1996) Bài 122 — Những vần ít dùng có u ở đầu (tr. 86–87)
  { rime: 'uyu', family: 'glide', stage: 5, exampleWord: 'khuỷu', isRare: true, sampleSentence: 'Đường đi khúc khuỷu.' },
  { rime: 'uyt', family: 'glide', stage: 5, exampleWord: 'huýt', isRare: true, sampleSentence: 'Bé tập huýt sáo.' },
  { rime: 'uynh', family: 'glide', stage: 5, exampleWord: 'huynh', isRare: true, sampleSentence: 'Phụ huynh đi họp.' },
  { rime: 'uych', family: 'glide', stage: 5, exampleWord: 'huỵch', isRare: true, sampleSentence: 'Các em chạy huỳnh huỵch.' },
  { rime: 'uâng', family: 'glide', stage: 5, exampleWord: 'khuâng', isRare: true, sampleSentence: 'Bâng khuâng tiễn bạn đi xa.' },
  { rime: 'uênh', family: 'glide', stage: 5, exampleWord: 'huênh', isRare: true, sampleSentence: 'Chớ nói huênh hoang.' },
  { rime: 'uêch', family: 'glide', stage: 5, exampleWord: 'nguệch', isRare: true, sampleSentence: 'Chữ viết nguệch ngoạc.' },
];

const SIMPLE_VOWEL_LETTER_MAP: Readonly<Record<string, string>> = {
  a: 'a',
  o: 'o',
  ô: 'oo',
  ơ: 'ow',
  e: 'e',
  ê: 'ee',
  i: 'i',
  u: 'u',
  ư: 'uw',
};

/** Deterministic ASCII-only slug for any SGK rime (0 collisions across all 153 rimes) */
export function toRimeAudioSlug(rime: string): string {
  return rime
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/oo/g, 'o2')
    .replace(/ă/g, 'aw')
    .replace(/â/g, 'aa')
    .replace(/ê/g, 'ee')
    .replace(/ô/g, 'oo')
    .replace(/ơ/g, 'ow')
    .replace(/ư/g, 'uw')
    .replace(/đ/g, 'dd');
}

/** Resolves the pre-rendered audio manifest key for any SGK rime (simple vowels reuse letters/*) */
export function getRimeAudioKey(rime: string): string {
  const norm = rime.normalize('NFC').trim().toLowerCase();
  const simpleId = SIMPLE_VOWEL_LETTER_MAP[norm];
  if (simpleId) return `letters/${simpleId}`;
  return `rimes/${toRimeAudioSlug(norm)}`;
}

export const RIME_CATALOG: readonly RimeEntry[] = RIME_SEEDS.map((seed) => {
  const spelled = spellRime(seed.rime);
  return {
    id: `rime-${seed.rime}`,
    rime: seed.rime,
    family: seed.family,
    codaGroup: resolveCodaGroup(seed, spelled.isChecked),
    volume: resolveRimeVolume(seed),
    stage: seed.stage,
    isChecked: spelled.isChecked,
    isRare: seed.isRare,
    sampleSentence: seed.sampleSentence,
    spokenRime: spelled.spokenRime,
    displayText: spelled.displayText,
    ttsText: spelled.ttsText,
    exampleWord: seed.exampleWord,
  };
});
