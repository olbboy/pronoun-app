import { splitSyllable } from './speller.ts';
import type { LineToken, ReadingPassage, SynthesisMatrix } from './types.ts';

/**
 * Curated classic Vietnamese poems, đồng dao, and folk riddles directly sourced from:
 * - SGK Tiếng Việt 1 · Tập Một (1990, NXB Giáo dục — Chủ biên Phạm Bích Hợp)
 * - SGK Tiếng Việt 1 · Tập Hai (1996, NXB Giáo dục — Trần Mạnh Hưởng, Nguyễn Có)
 */
export const READING_PASSAGES: readonly ReadingPassage[] = [
  {
    id: 'em-yeu-co-giao',
    title: 'Em yêu cô giáo',
    kind: 'poem',
    volume: 2,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 2 (1996), Bài 96 (iêu / yêu), tr. 35',
    audioKey: 'readings/em-yeu-co-giao',
    targetRimes: ['iêu', 'yêu'],
    illustrationKey: 'nha',
    lines: [
      'Em yêu cô giáo',
      'Chăm chỉ sớm chiều',
      'Dạy bảo mọi điều',
      'Cho em khôn lớn.',
    ],
    questions: [
      {
        id: 'q-eycg-hunt',
        kind: 'phoneme_hunt',
        prompt: 'Bé hãy chạm vào các tiếng có vần "iêu" hoặc "yêu" trong bài thơ nhé!',
        targetRimes: ['iêu', 'yêu'],
        requiredCount: 3,
        hint: 'Gợi ý: Hãy nhìn các tiếng tô màu ở dòng 1, dòng 2 và dòng 3 nhé!',
      },
      {
        id: 'q-eycg-comp',
        kind: 'comprehension',
        prompt: 'Cô giáo chăm chỉ sớm chiều làm gì cho em nhỏ?',
        options: [
          {
            label: 'Dạy bảo mọi điều cho em khôn lớn',
            correct: true,
            explanation: 'Chính xác! "Chăm chỉ sớm chiều / Dạy bảo mọi điều / Cho em khôn lớn."',
          },
          {
            label: 'Đi thả diều ngoài bãi cỏ',
            correct: false,
            explanation: 'Bé nghe lại dòng thơ thứ 3 và thứ 4 nhé!',
          },
          {
            label: 'Đi chợ mua quả khế vàng',
            correct: false,
            explanation: 'Cô giáo đang dạy bảo em nhỏ học bài đó bé ơi!',
          },
        ],
        hint: 'Bé đọc lại 2 dòng cuối của bài thơ nhé!',
      },
    ],
  },
  {
    id: 'cai-bong',
    title: 'Cái Bống',
    author: 'Đồng dao',
    kind: 'dong_dao',
    volume: 2,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 2 (1996), Tập đọc Bài 14, tr. 107',
    audioKey: 'readings/cai-bong',
    targetRimes: ['ong', 'ông', 'ơn', 'eo'],
    illustrationKey: 'nha',
    lines: [
      'Cái bống là cái bống bang',
      'Khéo sảy, khéo sàng cho mẹ nấu cơm.',
      'Mẹ bống đi chợ đường trơn,',
      'Bống ra gánh đỡ chạy cơn mưa ròng.',
    ],
    questions: [
      {
        id: 'q-cb-hunt',
        kind: 'phoneme_hunt',
        prompt: 'Tìm và chạm vào 3 tiếng có vần "ong", "ông", "ơn" hoặc "eo" trong bài đồng dao!',
        targetRimes: ['ong', 'ông', 'ơn', 'eo'],
        requiredCount: 3,
        hint: 'Hãy chạm vào các tiếng như bống, khéo, trơn, cơn hoặc ròng nhé!',
      },
      {
        id: 'q-cb-comp',
        kind: 'comprehension',
        prompt: 'Bống ngoan giúp mẹ làm những việc gì?',
        options: [
          {
            label: 'Sảy sàng gạo và ra gánh đỡ mẹ khi mưa',
            correct: true,
            explanation: 'Giỏi quá! Bống vừa khéo sảy sàng cho mẹ nấu cơm, vừa ra gánh đỡ mẹ chạy mưa.',
          },
          {
            label: 'Đi bắt cá vàng ngoài ao',
            correct: false,
            explanation: 'Bé đọc lại dòng 2 và dòng 4 xem Bống giúp mẹ việc gì nhé!',
          },
          {
            label: 'Ngồi xem trăng sáng ngoài sân',
            correct: false,
            explanation: 'Bống rất chăm chỉ giúp mẹ nấu cơm và gánh đỡ khi đi chợ về đó!',
          },
        ],
        hint: 'Bé nghe lại câu "Khéo sảy, khéo sàng..." và "Bống ra gánh đỡ..." nhé!',
      },
    ],
  },
  {
    id: 'chim-sau',
    title: 'Chim sâu',
    author: 'Phong Thu',
    kind: 'poem',
    volume: 2,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 2 (1996), Tập đọc Bài 29, tr. 126',
    audioKey: 'readings/chim-sau',
    targetRimes: ['ăt', 'ươi', 'im'],
    illustrationKey: 'tre',
    lines: [
      'Chim sâu nho nhỏ,',
      'Cái mỏ xinh xinh,',
      'Chăm nhặt, chăm tìm',
      'Bắt sâu cho lá.',
      'Cây yêu chim quá!',
      'Cây vẫy, cây vui,',
      'Búp nở, hoa cười',
      'Chào chim sâu đấy.',
    ],
    questions: [
      {
        id: 'q-cs-hunt',
        kind: 'phoneme_hunt',
        prompt: 'Chạm vào các tiếng có vần "im", "ăt" hoặc "ươi" trong bài thơ Chim sâu!',
        targetRimes: ['ăt', 'ươi', 'im'],
        requiredCount: 3,
        hint: 'Tìm các tiếng: chim, tìm, nhặt, bắt, cười nhé bé ơi!',
      },
      {
        id: 'q-cs-comp',
        kind: 'comprehension',
        prompt: 'Chim sâu giúp cây việc gì để cây vui nở hoa?',
        options: [
          {
            label: 'Chăm nhặt, bắt sâu bảo vệ lá xanh',
            correct: true,
            explanation: 'Đúng rồi! Chim sâu chăm nhặt bắt sâu cho lá nên cây yêu chim quá!',
          },
          {
            label: 'Tưới nước giếng cho cây',
            correct: false,
            explanation: 'Bé nghe lại dòng 3 và 4 xem chim sâu làm gì cho lá nhé!',
          },
          {
            label: 'Hái quả cam chín trên cành',
            correct: false,
            explanation: 'Chim sâu có chiếc mỏ xinh xinh để bắt sâu giúp lá xanh tươi đó!',
          },
        ],
        hint: 'Bé nghe lại khổ thơ đầu nhé!',
      },
    ],
  },
  {
    id: 'trang-sang',
    title: 'Trăng sáng sân nhà em',
    author: 'Trần Đăng Khoa',
    kind: 'poem',
    volume: 2,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 2 (1996), Tập đọc Bài 30, tr. 127',
    audioKey: 'readings/trang-sang',
    targetRimes: ['ăng', 'ang', 'en'],
    illustrationKey: 'den-long',
    lines: [
      'Ông trăng tròn sáng tỏ',
      'Soi rõ sân nhà em,',
      'Trăng khuya sáng hơn đèn,',
      'Ơi ông trăng sáng tỏ',
      'Soi rõ sân nhà em.',
    ],
    questions: [
      {
        id: 'q-ts-hunt',
        kind: 'phoneme_hunt',
        prompt: 'Bé hãy chạm vào 3 tiếng có vần "ăng", "ang" hoặc "en" nhé!',
        targetRimes: ['ăng', 'ang', 'en'],
        requiredCount: 3,
        hint: 'Chạm vào tiếng trăng, sáng hoặc đèn trong khổ thơ nhé!',
      },
      {
        id: 'q-ts-comp',
        kind: 'comprehension',
        prompt: 'Trong bài thơ, ánh trăng khuya được so sánh sáng hơn vật gì?',
        options: [
          {
            label: 'Sáng hơn ánh đèn',
            correct: true,
            explanation: 'Chính xác! "Trăng khuya sáng hơn đèn" — hình ảnh thật đẹp của nhà thơ Trần Đăng Khoa.',
          },
          {
            label: 'Sáng hơn bông hoa đỏ',
            correct: false,
            explanation: 'Bé nghe lại dòng thơ thứ 3 nhé!',
          },
          {
            label: 'Sáng hơn con cá vàng',
            correct: false,
            explanation: 'Bé tìm tiếng mang vần "en" ở dòng 3 nhé!',
          },
        ],
        hint: 'Đọc lại dòng thứ 3: "Trăng khuya sáng hơn..."',
      },
    ],
  },
  {
    id: 'he-ve',
    title: 'Hè về trên quê em',
    kind: 'poem',
    volume: 1,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 1 (1990), Bài 53 (im / um), tr. 67',
    audioKey: 'readings/he-ve',
    targetRimes: ['im', 'um'],
    illustrationKey: 'hoa',
    lines: [
      'Hè về trên quê em,',
      'Quả sim chín tim tím,',
      'Lá chen lá um tùm.',
    ],
    questions: [
      {
        id: 'q-hv-hunt',
        kind: 'phoneme_hunt',
        prompt: 'Chạm vào các tiếng mang cặp vần "im" và "um" nhé bé!',
        targetRimes: ['im', 'um'],
        requiredCount: 3,
        hint: 'Có các tiếng: sim, tim, tím, um, tùm đó bé ơi!',
      },
    ],
  },
  {
    id: 'do-em-chu-heo',
    title: 'Đố em: Ai thở phì phò?',
    kind: 'riddle',
    volume: 1,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 1 (1990), Bài 80 Ôn tập cuối HK I, tr. 119',
    audioKey: 'readings/do-em-chu-heo',
    targetRimes: ['o', 'it', 'ip'],
    illustrationKey: 'bo',
    lines: [
      'Con gì ăn no',
      'Má to mắt híp,',
      'Mồm kêu ụt ịt,',
      'Nằm thở phì phò?',
    ],
    questions: [
      {
        id: 'q-riddle-heo',
        kind: 'riddle_choice',
        prompt: 'Đố bé: Đây là con vật nào nhỉ?',
        options: [
          {
            label: 'Con lợn (con heo)',
            correct: true,
            explanation: 'Hoan hô! Chú heo ăn no, má tròn mắt híp, kêu ụt ịt thật đáng yêu!',
          },
          {
            label: 'Con mèo mướp',
            correct: false,
            explanation: 'Mèo kêu meo meo chứ không kêu ụt ịt đâu bé ơi!',
            illustrationKey: 'meo',
          },
          {
            label: 'Con vịt vàng',
            correct: false,
            explanation: 'Vịt kêu cạp cạp cơ, bé nghe lại dòng 3 "Mồm kêu ụt ịt" nhé!',
            illustrationKey: 'vit',
          },
        ],
        hint: 'Con vật nào kêu "ụt ịt" sau khi ăn no nhỉ?',
      },
    ],
  },
  {
    id: 'do-em-con-ong',
    title: 'Đố em: Ai làm mật ngọt?',
    kind: 'riddle',
    volume: 2,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 2 (1996), Mục Câu đố, tr. 115 & 138',
    audioKey: 'readings/do-em-con-ong',
    targetRimes: ['ong', 'oa', 'ot'],
    illustrationKey: 'hoa',
    lines: [
      'Con gì bé nhỏ',
      'Bay lượn vườn hoa,',
      'Chăm chỉ gần xa',
      'Làm nên mật ngọt?',
    ],
    questions: [
      {
        id: 'q-riddle-ong',
        kind: 'riddle_choice',
        prompt: 'Đố bé: Bạn nhỏ chăm chỉ nào làm ra mật ngọt?',
        options: [
          {
            label: 'Con ong',
            correct: true,
            explanation: 'Đúng rồi! Chú ong chăm chỉ bay khắp vườn hoa tạo nên mật ngọt thơm ngon!',
          },
          {
            label: 'Con cua đỏ',
            correct: false,
            explanation: 'Cua đỏ bò ngang trên cát chứ không bay lượn vườn hoa đâu nhé!',
            illustrationKey: 'cua',
          },
          {
            label: 'Con thỏ trắng',
            correct: false,
            explanation: 'Thỏ bông thích ăn cà rốt, không biết bay làm mật đâu bé ơi!',
            illustrationKey: 'tho',
          },
        ],
        hint: 'Bạn nào bay quanh vườn hoa và làm mật vàng ngọt lịm?',
      },
    ],
  },
  {
    id: 'do-em-ga-trong',
    title: 'Đố em: Ai gáy ò ó o?',
    kind: 'riddle',
    volume: 2,
    sgkSource: 'SGK Tiếng Việt 1 · Tập 2 (1996), Mục Câu đố, tr. 115 & 138',
    audioKey: 'readings/do-em-ga-trong',
    targetRimes: ['o', 'ao', 'ơi'],
    illustrationKey: 'ga',
    lines: [
      'Con gì mào đỏ',
      'Gáy vang ò ó o,',
      'Gọi ông mặt trời',
      'Thức dậy sớm mai?',
    ],
    questions: [
      {
        id: 'q-riddle-ga',
        kind: 'riddle_choice',
        prompt: 'Đố bé: Bạn nào có chiếc mào đỏ gáy vang mỗi sáng?',
        options: [
          {
            label: 'Gà trống',
            correct: true,
            explanation: 'Tuyệt vời! Chú gà trống gáy "ò ó o" — cũng chính là hình mở đầu Bài 1 chữ o SGK 1990!',
            illustrationKey: 'ga',
          },
          {
            label: 'Con bò sữa',
            correct: false,
            explanation: 'Bò sữa kêu ùm bò ngoài bãi cỏ chứ không có mào đỏ gáy sớm nhé!',
            illustrationKey: 'bo',
          },
          {
            label: 'Con cá vàng',
            correct: false,
            explanation: 'Cá vàng bơi dưới nước không gáy "ò ó o" đâu bé ơi!',
            illustrationKey: 'ca',
          },
        ],
        hint: 'Nghe tiếng gáy "ò ó o" quen thuộc của Bài 1 chữ o nhé!',
      },
    ],
  },
];

/**
 * Interactive Synthesis & Review Matrices directly inspired by:
 * - Tập 1 Bài 7 (tr. 12), Bài 22 (tr. 27), Bài 79–80 (tr. 118–119)
 * - Tập 2 Bài 95 (tr. 32)
 */
export const SYNTHESIS_MATRICES: readonly SynthesisMatrix[] = [
  {
    id: 'matrix-tap1-bai7',
    title: 'Bảng Ôn Tập Ghép Âm Chặng 1',
    subtitle: 'Chạm từng ô để nghe ghép phụ âm c, b, d, đ với nguyên âm o, a, ô, ơ, e, ê (trừ c + e/ê theo quy tắc vàng!)',
    sgkSource: 'SGK Tiếng Việt 1 · Tập 1 (1990), Bài 7 & 11, tr. 12–16',
    mode: 'onset_vowel',
    columns: [
      { key: 'a', label: 'a' },
      { key: 'o', label: 'o' },
      { key: 'ô', label: 'ô' },
      { key: 'ơ', label: 'ơ' },
      { key: 'e', label: 'e' },
      { key: 'ê', label: 'ê' },
    ],
    rows: [
      {
        key: 'b',
        label: 'b',
        cells: [
          { colKey: 'a', label: 'ba', word: 'ba', audioKey: 'spell/ba' },
          { colKey: 'o', label: 'bò', word: 'bò', audioKey: 'spell/bo-huyen' },
          { colKey: 'ô', label: 'bô', word: 'bô' },
          { colKey: 'ơ', label: 'bơ', word: 'bơ' },
          { colKey: 'e', label: 'bé', word: 'bé', audioKey: 'spell/be-sac' },
          { colKey: 'ê', label: 'bê', word: 'bê' },
        ],
      },
      {
        key: 'c',
        label: 'c',
        note: 'c không đứng trước e, ê',
        cells: [
          { colKey: 'a', label: 'cá', word: 'cá', audioKey: 'spell/ca-sac' },
          { colKey: 'o', label: 'cỏ', word: 'cỏ', audioKey: 'spell/co-hoi' },
          { colKey: 'ô', label: 'cô', word: 'cô' },
          { colKey: 'ơ', label: 'cờ', word: 'cờ', audioKey: 'spell/co-huyen' },
          null,
          null,
        ],
      },
      {
        key: 'd',
        label: 'd',
        cells: [
          { colKey: 'a', label: 'da', word: 'da' },
          { colKey: 'o', label: 'do', word: 'do' },
          { colKey: 'ô', label: 'dô', word: 'dô' },
          { colKey: 'ơ', label: 'dơ', word: 'dơ' },
          { colKey: 'e', label: 'dẻ', word: 'dẻ' },
          { colKey: 'ê', label: 'dê', word: 'dê', audioKey: 'spell/de-mu' },
        ],
      },
      {
        key: 'đ',
        label: 'đ',
        cells: [
          { colKey: 'a', label: 'đa', word: 'đa' },
          { colKey: 'o', label: 'đỏ', word: 'đỏ', audioKey: 'spell/do-hoi' },
          { colKey: 'ô', label: 'đô', word: 'đô' },
          { colKey: 'ơ', label: 'đỡ', word: 'đỡ' },
          { colKey: 'e', label: 'đe', word: 'đe' },
          { colKey: 'ê', label: 'đê', word: 'đê' },
        ],
      },
    ],
  },
  {
    id: 'matrix-tap1-bai22',
    title: 'Bảng Ôn Tập Chặng 2 & Quy Tắc Bạn K',
    subtitle: 'Nhìn vào hàng chữ "k": bạn k chỉ ghép với e, ê, i (ke, kê, ki) — nguyên bản Bài 22 SGK 1990!',
    sgkSource: 'SGK Tiếng Việt 1 · Tập 1 (1990), Bài 22, tr. 27',
    mode: 'onset_vowel',
    columns: [
      { key: 'a', label: 'a' },
      { key: 'o', label: 'o' },
      { key: 'ô', label: 'ô' },
      { key: 'ơ', label: 'ơ' },
      { key: 'e', label: 'e' },
      { key: 'ê', label: 'ê' },
      { key: 'i', label: 'i' },
      { key: 'u', label: 'u' },
    ],
    rows: [
      {
        key: 'v',
        label: 'v',
        cells: [
          { colKey: 'a', label: 'va', word: 'va' },
          { colKey: 'o', label: 'vỏ', word: 'vỏ' },
          { colKey: 'ô', label: 'vỗ', word: 'vỗ' },
          { colKey: 'ơ', label: 'vở', word: 'vở' },
          { colKey: 'e', label: 've', word: 've' },
          { colKey: 'ê', label: 'về', word: 'về' },
          { colKey: 'i', label: 'ví', word: 'ví' },
          { colKey: 'u', label: 'vu', word: 'vu' },
        ],
      },
      {
        key: 'r',
        label: 'r',
        cells: [
          { colKey: 'a', label: 'ra', word: 'ra' },
          { colKey: 'o', label: 'rỏ', word: 'rỏ' },
          { colKey: 'ô', label: 'rô', word: 'rô' },
          { colKey: 'ơ', label: 'rơ', word: 'rơ' },
          { colKey: 'e', label: 'rẻ', word: 'rẻ' },
          { colKey: 'ê', label: 'rễ', word: 'rễ' },
          { colKey: 'i', label: 'rì', word: 'rì' },
          { colKey: 'u', label: 'ru', word: 'ru' },
        ],
      },
      {
        key: 'h',
        label: 'h',
        cells: [
          { colKey: 'a', label: 'ha', word: 'ha' },
          { colKey: 'o', label: 'ho', word: 'ho' },
          { colKey: 'ô', label: 'hồ', word: 'hồ' },
          { colKey: 'ơ', label: 'hở', word: 'hở' },
          { colKey: 'e', label: 'hè', word: 'hè' },
          { colKey: 'ê', label: 'hề', word: 'hề' },
          { colKey: 'i', label: 'hí', word: 'hí' },
          { colKey: 'u', label: 'hu', word: 'hu' },
        ],
      },
      {
        key: 'k',
        label: 'k',
        note: 'Chỉ đi với e, ê, i!',
        cells: [
          null,
          null,
          null,
          null,
          { colKey: 'e', label: 'kẻ', word: 'kẻ', audioKey: 'spell/ke-hoi' },
          { colKey: 'ê', label: 'kê', word: 'kê' },
          { colKey: 'i', label: 'ki', word: 'ki' },
          null,
        ],
      },
      {
        key: 'kh',
        label: 'kh',
        cells: [
          { colKey: 'a', label: 'kha', word: 'kha' },
          { colKey: 'o', label: 'kho', word: 'kho' },
          { colKey: 'ô', label: 'khô', word: 'khô' },
          { colKey: 'ơ', label: 'khờ', word: 'khờ' },
          { colKey: 'e', label: 'khẽ', word: 'khẽ' },
          { colKey: 'ê', label: 'khế', word: 'khế', audioKey: 'spell/khe-sac' },
          { colKey: 'i', label: 'khỉ', word: 'khỉ' },
          { colKey: 'u', label: 'khu', word: 'khu' },
        ],
      },
    ],
  },
  {
    id: 'matrix-tap1-bai79',
    title: 'Bảng Tổng Ôn Nhóm Vần Tập 1 (11 Nguyên Âm × 7 Âm Cuối)',
    subtitle: 'Chạm từng ô vần để nghe đánh vần chuẩn — chuyển thể nguyên bản từ Bài 79 tr. 118 SGK 1990!',
    sgkSource: 'SGK Tiếng Việt 1 · Tập 1 (1990), Bài 79–80, tr. 118–119',
    mode: 'vowel_coda',
    columns: [
      { key: 'n', label: '-n' },
      { key: 'm', label: '-m' },
      { key: 'c', label: '-c' },
      { key: 't', label: '-t' },
      { key: 'p', label: '-p' },
      { key: 'iy', label: '-i / -y' },
      { key: 'ou', label: '-o / -u' },
    ],
    rows: [
      {
        key: 'a',
        label: 'a',
        cells: [
          { colKey: 'n', label: 'an', rime: 'an', audioKey: 'rimes/an' },
          { colKey: 'm', label: 'am', rime: 'am', audioKey: 'rimes/am' },
          { colKey: 'c', label: 'ac', rime: 'ac', audioKey: 'rimes/ac' },
          { colKey: 't', label: 'at', rime: 'at', audioKey: 'rimes/at' },
          { colKey: 'p', label: 'ap', rime: 'ap', audioKey: 'rimes/ap' },
          { colKey: 'iy', label: 'ai', rime: 'ai', audioKey: 'rimes/ai' },
          { colKey: 'ou', label: 'ao', rime: 'ao', audioKey: 'rimes/ao' },
        ],
      },
      {
        key: 'ă',
        label: 'ă',
        cells: [
          { colKey: 'n', label: 'ăn', rime: 'ăn', audioKey: 'rimes/awn' },
          { colKey: 'm', label: 'ăm', rime: 'ăm', audioKey: 'rimes/awm' },
          { colKey: 'c', label: 'ăc', rime: 'ăc', audioKey: 'rimes/awc' },
          { colKey: 't', label: 'ăt', rime: 'ăt', audioKey: 'rimes/awt' },
          { colKey: 'p', label: 'ăp', rime: 'ăp', audioKey: 'rimes/awp' },
          { colKey: 'iy', label: 'ay', rime: 'ay', audioKey: 'rimes/ay' },
          { colKey: 'ou', label: 'au', rime: 'au', audioKey: 'rimes/au' },
        ],
      },
      {
        key: 'â',
        label: 'â',
        cells: [
          { colKey: 'n', label: 'ân', rime: 'ân', audioKey: 'rimes/aan' },
          { colKey: 'm', label: 'âm', rime: 'âm', audioKey: 'rimes/aam' },
          { colKey: 'c', label: 'âc', rime: 'âc', audioKey: 'rimes/aac' },
          { colKey: 't', label: 'ât', rime: 'ât', audioKey: 'rimes/aat' },
          { colKey: 'p', label: 'âp', rime: 'âp', audioKey: 'rimes/aap' },
          { colKey: 'iy', label: 'ây', rime: 'ây', audioKey: 'rimes/aay' },
          { colKey: 'ou', label: 'âu', rime: 'âu', audioKey: 'rimes/aau' },
        ],
      },
      {
        key: 'o',
        label: 'o',
        cells: [
          { colKey: 'n', label: 'on', rime: 'on', audioKey: 'rimes/on' },
          { colKey: 'm', label: 'om', rime: 'om', audioKey: 'rimes/om' },
          { colKey: 'c', label: 'oc', rime: 'oc', audioKey: 'rimes/oc' },
          { colKey: 't', label: 'ot', rime: 'ot', audioKey: 'rimes/ot' },
          { colKey: 'p', label: 'op', rime: 'op', audioKey: 'rimes/op' },
          { colKey: 'iy', label: 'oi', rime: 'oi', audioKey: 'rimes/oi' },
          null,
        ],
      },
      {
        key: 'ô',
        label: 'ô',
        cells: [
          { colKey: 'n', label: 'ôn', rime: 'ôn', audioKey: 'rimes/oon' },
          { colKey: 'm', label: 'ôm', rime: 'ôm', audioKey: 'rimes/oom' },
          { colKey: 'c', label: 'ôc', rime: 'ôc', audioKey: 'rimes/ooc' },
          { colKey: 't', label: 'ôt', rime: 'ôt', audioKey: 'rimes/oot' },
          { colKey: 'p', label: 'ôp', rime: 'ôp', audioKey: 'rimes/oop' },
          { colKey: 'iy', label: 'ôi', rime: 'ôi', audioKey: 'rimes/ooi' },
          null,
        ],
      },
      {
        key: 'ơ',
        label: 'ơ',
        cells: [
          { colKey: 'n', label: 'ơn', rime: 'ơn', audioKey: 'rimes/own' },
          { colKey: 'm', label: 'ơm', rime: 'ơm', audioKey: 'rimes/owm' },
          null,
          { colKey: 't', label: 'ơt', rime: 'ơt', audioKey: 'rimes/owt' },
          { colKey: 'p', label: 'ơp', rime: 'ơp', audioKey: 'rimes/owp' },
          { colKey: 'iy', label: 'ơi', rime: 'ơi', audioKey: 'rimes/owi' },
          null,
        ],
      },
      {
        key: 'e',
        label: 'e',
        cells: [
          { colKey: 'n', label: 'en', rime: 'en', audioKey: 'rimes/en' },
          { colKey: 'm', label: 'em', rime: 'em', audioKey: 'rimes/em' },
          null,
          { colKey: 't', label: 'et', rime: 'et', audioKey: 'rimes/et' },
          { colKey: 'p', label: 'ep', rime: 'ep', audioKey: 'rimes/ep' },
          null,
          { colKey: 'ou', label: 'eo', rime: 'eo', audioKey: 'rimes/eo' },
        ],
      },
      {
        key: 'ê',
        label: 'ê',
        cells: [
          { colKey: 'n', label: 'ên', rime: 'ên', audioKey: 'rimes/een' },
          { colKey: 'm', label: 'êm', rime: 'êm', audioKey: 'rimes/eem' },
          null,
          { colKey: 't', label: 'êt', rime: 'êt', audioKey: 'rimes/eet' },
          { colKey: 'p', label: 'êp', rime: 'êp', audioKey: 'rimes/eep' },
          null,
          { colKey: 'ou', label: 'êu', rime: 'êu', audioKey: 'rimes/eeu' },
        ],
      },
      {
        key: 'i',
        label: 'i',
        cells: [
          { colKey: 'n', label: 'in', rime: 'in', audioKey: 'rimes/in' },
          { colKey: 'm', label: 'im', rime: 'im', audioKey: 'rimes/im' },
          null,
          { colKey: 't', label: 'it', rime: 'it', audioKey: 'rimes/it' },
          { colKey: 'p', label: 'ip', rime: 'ip', audioKey: 'rimes/ip' },
          null,
          { colKey: 'ou', label: 'iu', rime: 'iu', audioKey: 'rimes/iu' },
        ],
      },
      {
        key: 'u',
        label: 'u',
        cells: [
          { colKey: 'n', label: 'un', rime: 'un', audioKey: 'rimes/un' },
          { colKey: 'm', label: 'um', rime: 'um', audioKey: 'rimes/um' },
          { colKey: 'c', label: 'uc', rime: 'uc', audioKey: 'rimes/uc' },
          { colKey: 't', label: 'ut', rime: 'ut', audioKey: 'rimes/ut' },
          { colKey: 'p', label: 'up', rime: 'up', audioKey: 'rimes/up' },
          { colKey: 'iy', label: 'ui', rime: 'ui', audioKey: 'rimes/ui' },
          null,
        ],
      },
      {
        key: 'ư',
        label: 'ư',
        cells: [
          null,
          null,
          { colKey: 'c', label: 'ưc', rime: 'ưc', audioKey: 'rimes/uwc' },
          { colKey: 't', label: 'ưt', rime: 'ưt', audioKey: 'rimes/uwt' },
          null,
          { colKey: 'iy', label: 'ưi', rime: 'ưi', audioKey: 'rimes/uwi' },
          { colKey: 'ou', label: 'ưu', rime: 'ưu', audioKey: 'rimes/uwu' },
        ],
      },
    ],
  },
  {
    id: 'matrix-tap2-bai95',
    title: 'Sơ Đồ Vần Đôi iê / yê & ia / ua / ưa (Tập 2)',
    subtitle: 'Ôn cặp vần song sinh có âm đầu (iê) và đứng một mình (yê) — đúng Bài 95–98 trang 32–38 SGK Tập 2!',
    sgkSource: 'SGK Tiếng Việt 1 · Tập 2 (1996), Bài 95–98, tr. 32–38',
    mode: 'rime_branch',
    columns: [
      { key: 'v1', label: 'Vần có âm đầu (iê)' },
      { key: 'v2', label: 'Vần đứng riêng (yê)' },
      { key: 'ex', label: 'Tiếng mẫu SGK' },
    ],
    rows: [
      {
        key: 'ia-ua-ua',
        label: 'Đuôi -a',
        cells: [
          { colKey: 'v1', label: 'ia', rime: 'ia', audioKey: 'rimes/ia' },
          { colKey: 'v2', label: 'ua · ưa', rime: 'ua', audioKey: 'rimes/ua' },
          { colKey: 'ex', label: 'cua', word: 'cua', audioKey: 'spell/cua' },
        ],
      },
      {
        key: 'ien-yen',
        label: 'Đuôi -n',
        cells: [
          { colKey: 'v1', label: 'iên', rime: 'iên', audioKey: 'rimes/ieen' },
          { colKey: 'v2', label: 'yên', rime: 'yên', audioKey: 'rimes/yeen' },
          { colKey: 'ex', label: 'kiến', word: 'kiến', audioKey: 'spell/kien-sac' },
        ],
      },
      {
        key: 'iem-yem',
        label: 'Đuôi -m',
        cells: [
          { colKey: 'v1', label: 'iêm', rime: 'iêm', audioKey: 'rimes/ieem' },
          { colKey: 'v2', label: 'yêm', rime: 'yêm', audioKey: 'rimes/yeem' },
          { colKey: 'ex', label: 'yếm', word: 'yếm' },
        ],
      },
      {
        key: 'ieu-yeu',
        label: 'Đuôi -u (#p=19)',
        note: 'Bài 96 trang 34–35',
        cells: [
          { colKey: 'v1', label: 'iêu', rime: 'iêu', audioKey: 'rimes/ieeu' },
          { colKey: 'v2', label: 'yêu', rime: 'yêu', audioKey: 'rimes/yeeu' },
          { colKey: 'ex', label: 'diều · yêu', word: 'diều', audioKey: 'spell/dieu-huyen' },
        ],
      },
      {
        key: 'iet-yet',
        label: 'Đuôi -t (khép)',
        cells: [
          { colKey: 'v1', label: 'iêt', rime: 'iêt', audioKey: 'rimes/ieet' },
          { colKey: 'v2', label: 'yêt', rime: 'yêt', audioKey: 'rimes/yeet' },
          { colKey: 'ex', label: 'viết', word: 'viết', audioKey: 'spell/viet-sac' },
        ],
      },
      {
        key: 'ieng-yeng',
        label: 'Đuôi -ng',
        cells: [
          { colKey: 'v1', label: 'iêng', rime: 'iêng', audioKey: 'rimes/ieeng' },
          { colKey: 'v2', label: 'yêng', rime: 'yêng', audioKey: 'rimes/yeeng' },
          { colKey: 'ex', label: 'giếng', word: 'giếng', audioKey: 'spell/gieng-sac' },
        ],
      },
    ],
  },
];

export function findReadingPassageById(id: string): ReadingPassage | undefined {
  return READING_PASSAGES.find((p) => p.id === id);
}

export function findSynthesisMatrixById(id: string): SynthesisMatrix | undefined {
  return SYNTHESIS_MATRICES.find((m) => m.id === id);
}

const WORD_REGEX = /([\p{L}]+|[^\p{L}]+)/gu;
const IS_LETTER_REGEX = /^[\p{L}]+$/u;

/**
 * Splits a Vietnamese poetry/riddle line into clickable words and punctuation,
 * detecting whether each syllable's rime matches any of `targetRimes` regardless of tone!
 */
export function tokenizeVietnameseLine(
  line: string,
  targetRimes: readonly string[] = []
): LineToken[] {
  const normTargets = new Set(targetRimes.map((r) => r.normalize('NFC').trim().toLowerCase()));
  const rawTokens = line.match(WORD_REGEX) ?? [];
  return rawTokens.map((segment) => {
    if (!IS_LETTER_REGEX.test(segment)) {
      return { text: segment, kind: 'punct' };
    }
    const cleanWord = segment.normalize('NFC').toLowerCase();
    const { rime } = splitSyllable(cleanWord);
    const matchedRime = normTargets.has(rime) ? rime : undefined;
    return {
      text: segment,
      kind: 'word',
      cleanWord,
      matchedRime,
    };
  });
}
