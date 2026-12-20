import { getRimeAudioKey } from './rimes.ts';
import { SGK_TAP1_LESSONS } from './sgk-lessons-tap1.ts';
import { SGK_TAP2_LESSONS } from './sgk-lessons-tap2.ts';
import type { MicroLesson, SgkFullLesson, SgkSection, SynthesisMatrix } from './types.ts';

/**
 * 8 Duolingo-inspired Curriculum Sections spanning 100% of both classic textbooks
 * (Tập 1: Bài 1–80, Tập 2: Bài 81–125).
 */
export const SGK_SECTIONS: readonly SgkSection[] = [
  {
    id: 'sec-1',
    volume: 1,
    title: 'Phần 1 · Chữ Cái Đầu Tiên & 6 Dấu Thanh',
    subtitle: 'Bài 1–22 · o, c, a, d, đ, ô, ơ, e, ê, i, t, n, m, u, ư, y, l, b, v, h, k, kh, r',
    lessonRange: [1, 22],
    accentToken: 'coral',
    description: 'Khởi đầu êm ái từng chữ cái kèm 6 dấu thanh và bảng ôn quy tắc bạn k (Bài 22).',
  },
  {
    id: 'sec-2',
    volume: 1,
    title: 'Phần 2 · 11 Phụ Âm Ghép & Chữ In Hoa',
    subtitle: 'Bài 23–41 · x, s, g, gh, gi, ng, ngh, nh, th, ch, tr, q, qu, p, ph & A–Y',
    lessonRange: [23, 41],
    accentToken: 'ocean',
    description: 'Hoàn thiện trọn bộ 29 chữ cái, 11 phụ âm ghép, luật k/gh/ngh và bảng Chữ in hoa (Bài 41).',
  },
  {
    id: 'sec-3',
    volume: 1,
    title: 'Phần 3 · Vần Xuôi Tập 1 (-n, -m, -i/-y, -o/-u)',
    subtitle: 'Bài 42–64 · an→un, am→um, ai→ưi, ao→ưu & các bài Ôn tập định kỳ',
    lessonRange: [42, 64],
    accentToken: 'honey',
    description: 'Bước sang Phần Vần Tập 1 theo nhóm âm cuối n, m, i/y, o/u kèm thơ ứng dụng sinh động.',
  },
  {
    id: 'sec-4',
    volume: 1,
    title: 'Phần 4 · Vần Khép Tập 1 & Tổng Ôn Học Kì I',
    subtitle: 'Bài 65–80 · ac→ưc, at→ưt, ap→up · Bảng 11×7 vần & Câu đố cuối HK I',
    lessonRange: [65, 80],
    accentToken: 'bamboo',
    description: 'Làm chủ vần khép (-c, -t, -p) và tổng ôn trọn bảng 11 nguyên âm × 7 âm cuối (Bài 79–80).',
  },
  {
    id: 'sec-5',
    volume: 2,
    title: 'Phần 5 · Vần Đuôi -nh, -ch, -ng (Mở Đầu Tập 2)',
    subtitle: 'Bài 81–90 · anh, ênh, inh, ach, êch, ich, ang, eng, ăng, âng, ong, ông, ung, ưng',
    lessonRange: [81, 90],
    accentToken: 'coral',
    description: 'Mở đầu SGK Tập Hai (1996) với nhóm vần âm cuối nh, ch, ng giàu nhạc điệu.',
  },
  {
    id: 'sec-6',
    volume: 2,
    title: 'Phần 6 · Nguyên Âm Đôi ia/ua/ưa · iê/yê (#p=19) · uô · ươ',
    subtitle: 'Bài 91–108 · Bao gồm Bài 96 (iêu/yêu — cánh diều · Em yêu cô giáo)',
    lessonRange: [91, 108],
    accentToken: 'plum',
    description: 'Chinh phục cặp vần song sinh iê/yê (#p=19), uô và ươ — tinh hoa của Tập Hai.',
  },
  {
    id: 'sec-7',
    volume: 2,
    title: 'Phần 7 · Vần Có Âm Đệm o & u Ở Đầu',
    subtitle: 'Bài 109–120 · oa→oang (12 vần có o) · uê→uyêt (8 vần có u)',
    lessonRange: [109, 120],
    accentToken: 'ocean',
    description: 'Rèn phát âm tròn môi cho 20 vần có âm đệm o và u, sẵn sàng đọc mượt mọi văn bản.',
  },
  {
    id: 'sec-8',
    volume: 2,
    title: 'Phần 8 · 18 Vần Ít Dùng & Ôn Luyện Vào Tập Đọc',
    subtitle: 'Bài 121–125 · oay→ooc, uya→uêch · Tổ quốc Việt Nam · Năm điều Bác Hồ dạy',
    lessonRange: [121, 125],
    accentToken: 'jade',
    description: 'Hoàn thành trọn 153 vần Tiếng Việt và 3 bài ôn luyện kinh điển mở cửa vào 36 bài Tập đọc.',
  },
];

export const SGK_125_LESSONS: readonly SgkFullLesson[] = [
  ...SGK_TAP1_LESSONS,
  ...SGK_TAP2_LESSONS,
];

const SGK_MAP = new Map<string, SgkFullLesson>(SGK_125_LESSONS.map((l) => [l.id, l]));

export function findSgkLessonById(id: string): SgkFullLesson | undefined {
  return SGK_MAP.get(id);
}

export function findSgkLessonByNumber(lessonNumber: number): SgkFullLesson | undefined {
  return SGK_125_LESSONS.find((l) => l.lessonNumber === lessonNumber);
}

export function searchSgkLessons(query: string): readonly SgkFullLesson[] {
  const q = query.normalize('NFC').trim().toLowerCase();
  if (!q) return SGK_125_LESSONS;
  return SGK_125_LESSONS.filter((l) => {
    if (`bài ${l.lessonNumber}`.includes(q) || String(l.lessonNumber) === q) return true;
    if (l.title.toLowerCase().includes(q) || l.subtitle.toLowerCase().includes(q)) return true;
    if (l.focusItems.some((f) => f.toLowerCase().includes(q))) return true;
    if (l.applicationWords.some((w) => w.toLowerCase().includes(q))) return true;
    return false;
  });
}

/** Adapts any SgkFullLesson into the standard MicroLesson contract for LessonPage & Mastery tracking */
export function toMicroLesson(sgk: SgkFullLesson): MicroLesson {
  return {
    id: sgk.id,
    stageId: sgk.volume === 1 ? Math.min(4, Math.ceil(sgk.lessonNumber / 20)) : 5,
    order: sgk.lessonNumber,
    kind: sgk.kind === 'review' ? 'review' : 'standard',
    sgkBadge: `SGK Tập ${sgk.volume} · Bài ${sgk.lessonNumber} (${sgk.pageRange})`,
    title: sgk.title,
    subtitle: sgk.subtitle,
    focusPhonemes: sgk.focusItems,
    targetWords: sgk.applicationWords.length > 0 ? sgk.applicationWords : ['ba'],
    traceLetter: sgk.traceLetter,
    recommendedAges: sgk.volume === 1 ? ['4-5', '5-6'] : ['5-6'],
    anchorLadders: sgk.anchorLadders,
    applicationWords: sgk.applicationWords,
    readingPassageId: sgk.linkedReadingId,
    reviewMatrixId: sgk.reviewMatrixId,
  };
}

/** Generates a clean interactive SynthesisMatrix for review lessons without a static matrix */
export function buildDynamicReviewMatrix(sgk: SgkFullLesson): SynthesisMatrix {
  const focus = sgk.focusItems.slice(0, 8);
  const isRimeReview = focus.some((f) => f.length >= 2 && !['ch', 'gh', 'gi', 'kh', 'ng', 'ngh', 'nh', 'ph', 'qu', 'th', 'tr'].includes(f));

  if (isRimeReview) {
    return {
      id: `dyn-matrix-${sgk.id}`,
      title: `Bảng Ôn Tập ${sgk.title}`,
      subtitle: `Chạm từng vần & tiếng mẫu trong ${sgk.subtitle} để nghe phát âm chuẩn.`,
      sgkSource: `SGK Tập ${sgk.volume} · Bài ${sgk.lessonNumber} (${sgk.pageRange})`,
      mode: 'rime_branch',
      columns: [
        { key: 'rime', label: 'Vần ôn tập' },
        { key: 'word', label: 'Tiếng ứng dụng' },
      ],
      rows: focus.map((r, idx) => ({
        key: `${r}-${idx}`,
        label: `Nhóm ${idx + 1}`,
        cells: [
          { colKey: 'rime', label: r, rime: r, audioKey: getRimeAudioKey(r) },
          sgk.applicationWords[idx]
            ? { colKey: 'word', label: sgk.applicationWords[idx]!, word: sgk.applicationWords[idx]! }
            : null,
        ],
      })),
    };
  }

  const vowels = ['a', 'o', 'ô', 'ơ', 'e', 'ê'];
  return {
    id: `dyn-matrix-${sgk.id}`,
    title: `Bảng Ghép Âm ${sgk.title}`,
    subtitle: `Chạm các ô ghép âm đầu đã học trong ${sgk.subtitle} để ôn đọc trơn.`,
    sgkSource: `SGK Tập ${sgk.volume} · Bài ${sgk.lessonNumber} (${sgk.pageRange})`,
    mode: 'onset_vowel',
    columns: vowels.map((v) => ({ key: v, label: v })),
    rows: focus.slice(0, 5).map((onset) => {
      const restrictedFront = onset === 'k' || onset === 'gh' || onset === 'ngh';
      const forbiddenFront = onset === 'c' || onset === 'g' || onset === 'ng';
      return {
        key: onset,
        label: onset,
        note: restrictedFront ? 'Chỉ đi e, ê, i' : undefined,
        cells: vowels.map((v) => {
          const isFront = v === 'e' || v === 'ê';
          if (restrictedFront && !isFront) return null;
          if (forbiddenFront && isFront) return null;
          const word = `${onset}${v}`;
          return { colKey: v, label: word, word };
        }),
      };
    }),
  };
}
