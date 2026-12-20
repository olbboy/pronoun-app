import { findSgkLessonById, toMicroLesson } from './sgk-lessons.ts';
import { spellSyllable } from './speller.ts';
import { TONE_CATALOG, applyToneToSyllable } from './tones.ts';
import type { LearningStage, MicroLesson, ToneId, WordItem } from './types.ts';

export const WORD_BANK: readonly WordItem[] = [
  // Stage 1: a, b, c, o, ô, ơ, e, ê, d, đ
  { slug: 'ba', word: 'ba', category: 'Gia đình', meaning: 'Người bố thương yêu bé', sentence: 'Ba đưa bé đi chơi công viên.', stage: 1, ageBand: '3-4' },
  { slug: 'ba-huyen', word: 'bà', category: 'Gia đình', meaning: 'Bà nội, bà ngoại hiền hậu', sentence: 'Bà kể chuyện cổ tích cho bé nghe.', stage: 1, ageBand: '3-4' },
  { slug: 'ca-sac', word: 'cá', category: 'Động vật', meaning: 'Chú cá nhỏ bơi lội tung tăng', sentence: 'Con cá vàng bơi trong ao trong.', stage: 1, ageBand: '3-4', illustrationKey: 'ca' },
  { slug: 'bo-huyen', word: 'bò', category: 'Động vật', meaning: 'Chú bò sữa ăn cỏ ngoài đồng', sentence: 'Con bò ăn cỏ xanh rì.', stage: 1, ageBand: '3-4', illustrationKey: 'bo' },
  { slug: 'co-hoi', word: 'cỏ', category: 'Thiên nhiên', meaning: 'Thảm cỏ xanh mượt dưới nắng', sentence: 'Sân vườn có đám cỏ non xanh.', stage: 1, ageBand: '3-4' },
  { slug: 'co-huyen', word: 'cờ', category: 'Đồ vật', meaning: 'Lá cờ đỏ tươi bay trong gió', sentence: 'Lá cờ bay phấp phới sân trường.', stage: 1, ageBand: '3-4' },
  { slug: 'be-sac', word: 'bé', category: 'Gia đình', meaning: 'Em bé nhỏ vui vẻ học vần', sentence: 'Bé cười tươi khi ghép đúng từ.', stage: 1, ageBand: '3-4' },
  { slug: 'de-mu', word: 'dê', category: 'Động vật', meaning: 'Chú dê nhỏ hiền lành', sentence: 'Chú dê con kêu be be ngoài bãi cỏ.', stage: 1, ageBand: '3-4' },
  { slug: 'do-hoi', word: 'đỏ', category: 'Thiên nhiên', meaning: 'Màu đỏ tươi ấm áp', sentence: 'Bông hoa màu đỏ nở bên cửa sổ.', stage: 1, ageBand: '3-4', illustrationKey: 'hoa' },

  // Stage 2: 6 Tones + m, n, l, h, g, t, v, i, u, ư
  { slug: 'me-nang', word: 'mẹ', category: 'Gia đình', meaning: 'Mẹ hiền luôn ôm ấp vỗ về bé', sentence: 'Mẹ nấu bữa sáng thơm lừng cho bé.', stage: 2, ageBand: '3-4' },
  { slug: 'ga-huyen', word: 'gà', category: 'Động vật', meaning: 'Bé Gà Nắng dễ thương', sentence: 'Chú gà con gọi ông mặt trời thức dậy.', stage: 2, ageBand: '3-4', illustrationKey: 'ga' },
  { slug: 'la-sac', word: 'lá', category: 'Thiên nhiên', meaning: 'Chiếc lá xanh đón ánh nắng mai', sentence: 'Chiếc lá khẽ rung trong làn gió nhẹ.', stage: 2, ageBand: '3-4' },
  { slug: 'ma-ngang', word: 'ma', category: 'Đồ vật', meaning: 'Tiếng mẫu luyện thanh ngang', sentence: 'Bé đọc thanh ngang nhẹ nhàng: ma.', stage: 2, ageBand: '4-5' },
  { slug: 'ma-sac', word: 'má', category: 'Gia đình', meaning: 'Đôi má hồng phúng phính của bé', sentence: 'Bé có đôi má tròn đáng yêu.', stage: 2, ageBand: '4-5' },
  { slug: 'ma-nga', word: 'mã', category: 'Đồ vật', meaning: 'Tiếng mẫu luyện dấu ngã', sentence: 'Bé đọc dấu ngã ngân cao: mã.', stage: 2, ageBand: '4-5' },
  { slug: 'bi', word: 'bi', category: 'Đồ vật', meaning: 'Viên bi ve trong suốt nhiều màu', sentence: 'Bé xếp các viên bi thành hàng tròn.', stage: 2, ageBand: '3-4' },
  { slug: 'cua', word: 'cua', category: 'Động vật', meaning: 'Chú cua đỏ bò ngang trên bãi biển', sentence: 'Con cua nhỏ giơ hai chiếc càng xinh.', stage: 2, ageBand: '4-5', illustrationKey: 'cua' },
  { slug: 'vit', word: 'vịt', category: 'Động vật', meaning: 'Chú vịt vàng bơi trên mặt hồ', sentence: 'Vịt con kêu cạp cạp gọi mẹ.', stage: 2, ageBand: '4-5', illustrationKey: 'vit' },

  // Stage 3: Digraphs & Golden Orthography Rules
  { slug: 'nha-huyen', word: 'nhà', category: 'Đồ vật', meaning: 'Ngôi nhà mái ngói ấm cúng', sentence: 'Ngôi nhà nhỏ có vườn hoa trước sân.', stage: 3, ageBand: '4-5', illustrationKey: 'nha' },
  { slug: 'tho-hoi', word: 'thỏ', category: 'Động vật', meaning: 'Chú thỏ trắng đôi tai dài mềm', sentence: 'Thỏ bông thích ăn củ cà rốt giòn.', stage: 3, ageBand: '4-5', illustrationKey: 'tho' },
  { slug: 'tre', word: 'tre', category: 'Thiên nhiên', meaning: 'Lũy tre xanh quê hương Việt Nam', sentence: 'Cây tre xanh vươn cao đón nắng sớm.', stage: 3, ageBand: '4-5', illustrationKey: 'tre' },
  { slug: 'khe-sac', word: 'khế', category: 'Thức ăn', meaning: 'Quả khế năm cánh hình ngôi sao', sentence: 'Quả khế chín vàng ươm trên cành.', stage: 3, ageBand: '4-5', illustrationKey: 'khe' },
  { slug: 'ghe-sac', word: 'ghế', category: 'Đồ vật', meaning: 'Chiếc ghế gỗ nhỏ vừa tầm bé ngồi', sentence: 'Bé tự kê chiếc ghế gỗ gọn gàng.', stage: 3, ageBand: '4-5', illustrationKey: 'ghe' },
  { slug: 'nghe', word: 'nghe', category: 'Gia đình', meaning: 'Lắng nghe tiếng chim và giọng đọc', sentence: 'Bé chăm chú nghe bà kể chuyện.', stage: 3, ageBand: '4-5' },
  { slug: 'ke-hoi', word: 'kẻ', category: 'Đồ vật', meaning: 'Kẻ đường thẳng ngay ngắn', sentence: 'Bé dùng thước gỗ kẻ đường thẳng tắp.', stage: 3, ageBand: '4-5' },
  { slug: 'qua-huyen', word: 'quà', category: 'Đồ vật', meaning: 'Hộp quà buộc nơ xinh xắn', sentence: 'Ông tặng bé hộp quà xếp chữ gỗ.', stage: 3, ageBand: '4-5' },
  // New Stage 3 SGK 1990 words (ch, ph, gi)
  { slug: 'cho-sac', word: 'chó', category: 'Động vật', meaning: 'Chú chó nhỏ trung thành vẫy đuôi', sentence: 'Chú chó nhỏ chạy ra cổng mừng bé về.', stage: 3, ageBand: '4-5' },
  { slug: 'pho-hoi', word: 'phở', category: 'Thức ăn', meaning: 'Bát phở nóng hổi thơm mùi hành', sentence: 'Sáng Chủ nhật cả nhà cùng ăn phở ngon.', stage: 3, ageBand: '4-5' },
  { slug: 'gi-huyen', word: 'gì', category: 'Gia đình', meaning: 'Tiếng hỏi quen thuộc (cái gì, con gì)', sentence: 'Đố bé trong giỏ mây có quả gì nào?', stage: 3, ageBand: '4-5' },

  // Stage 4: Compound Rimes & Checked Rimes (Tập 1)
  { slug: 'cam', word: 'cam', category: 'Thức ăn', meaning: 'Quả cam mọng nước ngọt lành', sentence: 'Mẹ vắt nước cam tươi cho bé uống.', stage: 4, ageBand: '5-6', illustrationKey: 'cam' },
  { slug: 'meo-huyen', word: 'mèo', category: 'Động vật', meaning: 'Chú mèo mướp cuộn tròn ngủ trưa', sentence: 'Mèo con kêu meo meo thật dịu dàng.', stage: 4, ageBand: '5-6', illustrationKey: 'meo' },
  { slug: 'banh-sac', word: 'bánh', category: 'Thức ăn', meaning: 'Ổ bánh mì vàng giòn thơm bơ', sentence: 'Sáng nay bé ăn bánh mì giòn rụm.', stage: 4, ageBand: '5-6', illustrationKey: 'banh-mi' },
  { slug: 'den-huyen', word: 'đèn', category: 'Đồ vật', meaning: 'Chiếc đèn lồng đỏ rực đêm rằm', sentence: 'Bé cầm đèn lồng đi rước trăng thu.', stage: 4, ageBand: '5-6', illustrationKey: 'den-long' },
  { slug: 'cap-nang', word: 'cặp', category: 'Đồ vật', meaning: 'Chiếc cặp sách xinh đi lớp một', sentence: 'Bé tự soạn sách vở vào chiếc cặp nhỏ.', stage: 4, ageBand: '5-6' },
  { slug: 'hong-huyen', word: 'hồng', category: 'Thiên nhiên', meaning: 'Đóa hoa hồng thơm ngát sân vườn', sentence: 'Bông hoa hồng nở rộ sáng sớm nay.', stage: 4, ageBand: '5-6', illustrationKey: 'hoa' },
  { slug: 'sao', word: 'sao', category: 'Thiên nhiên', meaning: 'Ngôi sao vàng tỏa sáng bầu trời', sentence: 'Bé nhận được ba ngôi sao lấp lánh.', stage: 4, ageBand: '5-6', illustrationKey: 'mat-troi' },
  { slug: 'troi-huyen', word: 'trời', category: 'Thiên nhiên', meaning: 'Ông mặt trời tỏa nắng ấm áp', sentence: 'Ông mặt trời mỉm cười chào ngày mới.', stage: 4, ageBand: '5-6', illustrationKey: 'mat-troi' },
  // New Stage 4 SGK 1990 words (Bài 53 im/um & Bài 63 iu/ưu)
  { slug: 'chim', word: 'chim', category: 'Động vật', meaning: 'Chú chim nhỏ hót líu lo trên cành', sentence: 'Tổ chim non nằm gọn trên cành lá xanh.', stage: 4, ageBand: '5-6', illustrationKey: 'tre' },
  { slug: 'chum-huyen', word: 'chùm', category: 'Thiên nhiên', meaning: 'Chùm nhãn, chùm nho sai trĩu quả', sentence: 'Bà hái chùm nhãn ngọt mời bé ăn chiều.', stage: 4, ageBand: '5-6' },
  { slug: 'riu-huyen', word: 'rìu', category: 'Đồ vật', meaning: 'Cái rìu nhỏ trong truyện cổ tích', sentence: 'Chú tiều phu giữ chiếc rìu gỗ thật cẩn thận.', stage: 4, ageBand: '5-6' },
  { slug: 'cuu-huyen', word: 'cừu', category: 'Động vật', meaning: 'Chú cừu trắng có bộ lông bông mềm', sentence: 'Đàn cừu non gặm cỏ trên thảo nguyên xanh.', stage: 4, ageBand: '5-6', illustrationKey: 'bo' },

  // Stage 5: Diphthongs, Glides & Pre-Grade-1 Mastery (Tập 2)
  { slug: 'hoa', word: 'hoa', category: 'Thiên nhiên', meaning: 'Bông hoa tươi sắc màu rực rỡ', sentence: 'Bé tưới nước cho khóm hoa trước nhà.', stage: 5, ageBand: '5-6', illustrationKey: 'hoa' },
  { slug: 'chuoi-sac', word: 'chuối', category: 'Thức ăn', meaning: 'Nải chuối chín vàng ngọt thơm', sentence: 'Bé ăn một quả chuối chín mỗi chiều.', stage: 5, ageBand: '5-6', illustrationKey: 'chuoi' },
  { slug: 'buoi-hoi', word: 'bưởi', category: 'Thức ăn', meaning: 'Quả bưởi tròn thơm mùi vỏ xanh', sentence: 'Bà tách múi bưởi ngọt mời cả nhà.', stage: 5, ageBand: '5-6', illustrationKey: 'buoi' },
  { slug: 'muop-sac', word: 'mướp', category: 'Thức ăn', meaning: 'Giàn mướp xanh nở hoa vàng tươi', sentence: 'Vườn nhà bà có giàn mướp trĩu quả.', stage: 5, ageBand: '5-6' },
  { slug: 'gieng-sac', word: 'giếng', category: 'Thiên nhiên', meaning: 'Giếng nước trong mát nơi làng quê', sentence: 'Nước giếng trong veo mát lành.', stage: 5, ageBand: '5-6' },
  { slug: 'quyen-hoi', word: 'quyển', category: 'Đồ vật', meaning: 'Quyển sách tranh nhiều sắc màu', sentence: 'Bé mở quyển truyện tranh tập đánh vần.', stage: 5, ageBand: '5-6' },
  { slug: 'chuong', word: 'chuông', category: 'Đồ vật', meaning: 'Tiếng chuông ngân vang leng keng', sentence: 'Chiếc chuông gió reo vui ngoài hiên.', stage: 5, ageBand: '5-6' },
  { slug: 'kien-sac', word: 'kiến', category: 'Động vật', meaning: 'Chú kiến chăm chỉ đi thành hàng', sentence: 'Đàn kiến nhỏ nối đuôi nhau tha mồi.', stage: 5, ageBand: '5-6' },
  // New Stage 5 SGK 1996 Tập 2 words (Bài 96 #p=19 iêu/yêu, Bài 97 iêt/yêt, Bài 119 uyên, Tập đọc)
  { slug: 'dieu-huyen', word: 'diều', category: 'Đồ vật', meaning: 'Cánh diều giấy bay cao trên đồng gió', sentence: 'Chiều mùa hè bé ngắm cánh diều chao nghiêng.', stage: 5, ageBand: '5-6' },
  { slug: 'yeu', word: 'yêu', category: 'Gia đình', meaning: 'Tình yêu thương ấm áp dành cho gia đình', sentence: 'Em yêu cô giáo, yêu quý cha mẹ và ông bà.', stage: 5, ageBand: '5-6', illustrationKey: 'nha' },
  { slug: 'viet-sac', word: 'viết', category: 'Đồ vật', meaning: 'Tập viết những nét chữ đầu tiên', sentence: 'Bé chăm chỉ tập viết nét chữ tròn đều.', stage: 5, ageBand: '5-6' },
  { slug: 'thuyen-huyen', word: 'thuyền', category: 'Đồ vật', meaning: 'Con thuyền nhỏ lướt nhẹ trên sóng xanh', sentence: 'Đi thuyền trong vịnh Hạ Long thấy núi non tuyệt đẹp.', stage: 5, ageBand: '5-6' },
  { slug: 'trang', word: 'trăng', category: 'Thiên nhiên', meaning: 'Ông trăng tròn sáng tỏ sân nhà em', sentence: 'Ông trăng tròn sáng tỏ soi rõ sân nhà em.', stage: 5, ageBand: '5-6', illustrationKey: 'den-long' },
];

export const CURRICULUM_STAGES: readonly LearningStage[] = [
  {
    id: 1,
    slug: 'chang-1-mo-dau',
    volume: 1,
    sgkReference: 'SGK Tập 1 (1990) Bài 1–9 & GDPT 2018',
    title: 'Chặng 1: Chữ Đầu Tiên & Ghép Tiếng Ngay',
    subtitle: 'a, b, c, o, ô, ơ, e, ê, d, đ · Bảng ôn tập Chặng 1',
    ageHint: 'Tập 1 · Phù hợp bé 3–4 tuổi',
    accentToken: 'coral',
    guidebookSummary:
      'Kết hợp nhịp đi dịu nhẹ của SGK Tiếng Việt 1 (1990) — bắt đầu bằng bậc thang trực quan (kéo co → co → c, cái ca → ca → a) — với nhóm âm vị dễ ghép nghĩa ngay (ba, bà, cá, bò, cỏ, cờ, bé, dê, đỏ).',
    guidebookTips: [
      'Luôn đọc theo tên âm (bờ, cờ, dờ, đờ) đúng Chú ý sư phạm tr. 122 SGK 1990, chưa đòi hỏi bé thuộc tên chữ cái (bê, xê).',
      'Mỗi bài bắt đầu bằng "Trang sách mẫu" bậc thang: chạm từng bậc để bé thấy tiếng tách ra thành âm rất tự nhiên.',
    ],
    lessons: [
      {
        id: 'stage-1-1',
        stageId: 1,
        order: 1,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 2–4 (tr. 7–9)',
        title: 'Âm a · bờ · cờ',
        subtitle: 'Ghép ngay: ba · bà · cá',
        focusPhonemes: ['a', 'b', 'c'],
        targetWords: ['ba', 'bà', 'cá'],
        traceLetter: 'a',
        recommendedAges: ['3-4', '4-5'],
        anchorLadders: [
          {
            targetToken: 'a',
            phrase: 'cái ca',
            syllable: 'ca',
            focusUnit: 'a',
            role: 'vowel',
            illustrationKey: 'ca',
            applicationWords: ['ba', 'bà', 'cá'],
          },
          {
            targetToken: 'c',
            phrase: 'con cá',
            syllable: 'cá',
            focusUnit: 'c',
            role: 'consonant',
            illustrationKey: 'ca',
            applicationWords: ['ca', 'cà', 'cá'],
          },
        ],
        applicationWords: ['ba', 'bà', 'cá', 'ca', 'cà'],
      },
      {
        id: 'stage-1-2',
        stageId: 1,
        order: 2,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 1 & 8 (tr. 6, 13)',
        title: 'Âm o · ô · ơ',
        subtitle: 'Ghép ngay: bò · cỏ · cờ',
        focusPhonemes: ['o', 'ô', 'ơ'],
        targetWords: ['bò', 'cỏ', 'cờ'],
        traceLetter: 'o',
        recommendedAges: ['3-4', '4-5'],
        anchorLadders: [
          {
            targetToken: 'o',
            phrase: 'con bò',
            syllable: 'bò',
            focusUnit: 'o',
            role: 'vowel',
            illustrationKey: 'bo',
            applicationWords: ['bò', 'cỏ', 'co'],
          },
          {
            targetToken: 'ơ',
            phrase: 'lá cờ',
            syllable: 'cờ',
            focusUnit: 'ơ',
            role: 'vowel',
            applicationWords: ['cờ', 'cô', 'bơ'],
          },
        ],
        applicationWords: ['bò', 'cỏ', 'cờ', 'cô', 'bơ'],
      },
      {
        id: 'stage-1-3',
        stageId: 1,
        order: 3,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 5 & 9 (tr. 10, 14)',
        title: 'Âm e · ê · dờ · đờ',
        subtitle: 'Ghép ngay: bé · dê · đỏ',
        focusPhonemes: ['e', 'ê', 'd', 'đ'],
        targetWords: ['bé', 'dê', 'đỏ'],
        traceLetter: 'e',
        recommendedAges: ['3-4', '4-5'],
        anchorLadders: [
          {
            targetToken: 'd',
            phrase: 'con dê',
            syllable: 'dê',
            focusUnit: 'd',
            role: 'consonant',
            applicationWords: ['dê', 'da', 'dẻ'],
          },
          {
            targetToken: 'đ',
            phrase: 'hoa đỏ',
            syllable: 'đỏ',
            focusUnit: 'đ',
            role: 'consonant',
            illustrationKey: 'hoa',
            applicationWords: ['đỏ', 'bé', 'đa'],
          },
        ],
        applicationWords: ['bé', 'dê', 'đỏ', 'da', 'đa'],
      },
      {
        id: 'stage-1-review',
        stageId: 1,
        order: 4,
        kind: 'review',
        sgkBadge: 'SGK Tập 1 · Bài 7 Ôn tập (tr. 12)',
        title: 'Ôn Tập Ma Trận Chặng 1',
        subtitle: 'Ghép bảng c · b · d · đ với o · a · ô · ơ · e · ê',
        focusPhonemes: ['c', 'b', 'd', 'đ'],
        targetWords: ['cá', 'bò', 'dê', 'đỏ'],
        traceLetter: 'c',
        recommendedAges: ['3-4', '4-5'],
        reviewMatrixId: 'matrix-tap1-bai7',
      },
    ],
  },
  {
    id: 2,
    slug: 'chang-2-thanh-dieu',
    volume: 1,
    sgkReference: 'SGK Tập 1 (1990) Bài 4, 6, 10–22 & Bài 41',
    title: 'Chặng 2: 6 Thanh Điệu & Phụ Âm Gần Gũi',
    subtitle: 'm, n, l, g, h, t, v · i, u, ư · Bảng ôn Bài 22',
    ageHint: 'Tập 1 · Phù hợp bé 3–5 tuổi',
    accentToken: 'honey',
    guidebookSummary:
      'Kết hợp mô hình vòng tròn thanh điệu trực quan (Bài 4 & 6 SGK 1990) với âm nhạc marimba giúp bé làm chủ 6 dấu thanh và nhận ra ngay quy tắc chữ k chỉ đi cùng e, ê, i ở bảng ôn Bài 22.',
    guidebookTips: [
      'Cho bé dùng tay vạch theo chiều dấu huyền (\\), dấu sắc (/), dấu hỏi (?) giống hình các bạn nhỏ múa dấu trong SGK 1990.',
      'Ở bài Ôn tập Chặng 2, chỉ cho bé thấy hàng chữ k chỉ sáng ở 3 ô e, ê, i (ke, kê, ki).',
    ],
    lessons: [
      {
        id: 'stage-2-1',
        stageId: 2,
        order: 1,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 12 & 15',
        title: 'Mẹ · Gà · Lá',
        subtitle: 'Âm mờ · gờ · lờ & dấu sắc, huyền, nặng',
        focusPhonemes: ['m', 'g', 'l'],
        targetWords: ['mẹ', 'gà', 'lá'],
        traceLetter: 'm',
        recommendedAges: ['3-4', '4-5'],
        anchorLadders: [
          {
            targetToken: 'm',
            phrase: 'mẹ hiền',
            syllable: 'mẹ',
            focusUnit: 'm',
            role: 'consonant',
            applicationWords: ['mẹ', 'má', 'mèo'],
          },
          {
            targetToken: 'g',
            phrase: 'gà nắng',
            syllable: 'gà',
            focusUnit: 'g',
            role: 'consonant',
            illustrationKey: 'ga',
            applicationWords: ['gà', 'lá', 'bi'],
          },
        ],
        applicationWords: ['mẹ', 'gà', 'lá'],
      },
      {
        id: 'stage-2-2',
        stageId: 2,
        order: 2,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 4 & 6 (tr. 9, 11)',
        title: 'Vũ Điệu 6 Dấu Thanh',
        subtitle: 'Phân biệt ngang · huyền · sắc · hỏi · ngã · nặng',
        focusPhonemes: ['m', 'a'],
        targetWords: ['ma', 'má', 'mã'],
        traceLetter: 'g',
        recommendedAges: ['4-5', '5-6'],
      },
      {
        id: 'stage-2-3',
        stageId: 2,
        order: 3,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 10, 13, 18',
        title: 'Âm i · u · ư · vờ',
        subtitle: 'Ghép ngay: bi · cua · vịt',
        focusPhonemes: ['i', 'u', 'ư', 'v'],
        targetWords: ['bi', 'cua', 'vịt'],
        traceLetter: 'u',
        recommendedAges: ['4-5'],
        anchorLadders: [
          {
            targetToken: 'u',
            phrase: 'con cua',
            syllable: 'cua',
            focusUnit: 'ua',
            role: 'rime',
            illustrationKey: 'cua',
            applicationWords: ['bi', 'cua', 'vịt'],
          },
          {
            targetToken: 'v',
            phrase: 'con vịt',
            syllable: 'vịt',
            focusUnit: 'v',
            role: 'consonant',
            illustrationKey: 'vit',
            applicationWords: ['vịt', 'bi', 'cua'],
          },
        ],
        applicationWords: ['bi', 'cua', 'vịt'],
      },
      {
        id: 'stage-2-review',
        stageId: 2,
        order: 4,
        kind: 'review',
        sgkBadge: 'SGK Tập 1 · Bài 22 Ôn tập (tr. 27)',
        title: 'Ôn Tập Bảng v · r · h · k · kh',
        subtitle: 'Khám phá quy tắc bạn k chỉ đi cùng e, ê, i',
        focusPhonemes: ['v', 'r', 'h', 'k', 'kh'],
        targetWords: ['gà', 'lá', 'kẻ', 'khế'],
        traceLetter: 'h',
        recommendedAges: ['4-5', '5-6'],
        reviewMatrixId: 'matrix-tap1-bai22',
      },
    ],
  },
  {
    id: 3,
    slug: 'chang-3-phu-am-ghep',
    volume: 1,
    sgkReference: 'SGK Tập 1 (1990) Bài 25–36 (tr. 30–41)',
    title: 'Chặng 3: 11 Phụ Âm Ghép & Quy Tắc Vàng',
    subtitle: 'nh, th, tr, g/gh, ng/ngh, kh, k, qu, ch, ph, gi',
    ageHint: 'Tập 1 · Phù hợp bé 4–6 tuổi',
    accentToken: 'ocean',
    guidebookSummary:
      'Giai đoạn bản lề hoàn thiện trọn bộ 11 phụ âm ghép (bổ sung bài riêng cho ch · ph · gi đúng SGK Tập 1 Bài 26, 33, 36) và ghi nhớ mẹo "Bộ ba kén bạn e, ê, i" (k, gh, ngh).',
    guidebookTips: [
      'Mẹo vàng: Chỉ sau k, gh, ngh mới là e, ê, i (ghế, nghe, kẻ).',
      'Chữ q luôn đi kèm bạn u tạo thành âm đầu quờ (quà, quả); tiếng "gì" đọc là giờ-i-gi-huyền-gì.',
    ],
    lessons: [
      {
        id: 'stage-3-1',
        stageId: 3,
        order: 1,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 30, 31, 34',
        title: 'Âm nhờ · thờ · trờ',
        subtitle: 'Ghép ngay: nhà · thỏ · tre',
        focusPhonemes: ['nh', 'th', 'tr'],
        targetWords: ['nhà', 'thỏ', 'tre'],
        traceLetter: 'n',
        recommendedAges: ['4-5', '5-6'],
        anchorLadders: [
          {
            targetToken: 'nh',
            phrase: 'ngôi nhà',
            syllable: 'nhà',
            focusUnit: 'nh',
            role: 'digraph',
            illustrationKey: 'nha',
            applicationWords: ['nhà', 'thỏ', 'tre'],
          },
          {
            targetToken: 'th',
            phrase: 'chú thỏ',
            syllable: 'thỏ',
            focusUnit: 'th',
            role: 'digraph',
            illustrationKey: 'tho',
            applicationWords: ['thỏ', 'tre', 'nhà'],
          },
        ],
        applicationWords: ['nhà', 'thỏ', 'tre'],
      },
      {
        id: 'stage-3-2',
        stageId: 3,
        order: 2,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 20, 25, 29',
        title: 'Phép Màu g/gh · ng/ngh',
        subtitle: 'Ghép ngay: ghế · nghe · khế',
        focusPhonemes: ['gh', 'ngh', 'kh'],
        targetWords: ['ghế', 'nghe', 'khế'],
        traceLetter: 'h',
        recommendedAges: ['4-5', '5-6'],
        anchorLadders: [
          {
            targetToken: 'gh',
            phrase: 'ghế gỗ',
            syllable: 'ghế',
            focusUnit: 'gh',
            role: 'digraph',
            illustrationKey: 'ghe',
            applicationWords: ['ghế', 'nghe', 'khế'],
          },
          {
            targetToken: 'kh',
            phrase: 'quả khế',
            syllable: 'khế',
            focusUnit: 'kh',
            role: 'digraph',
            illustrationKey: 'khe',
            applicationWords: ['khế', 'ghế', 'nghe'],
          },
        ],
        applicationWords: ['ghế', 'nghe', 'khế'],
      },
      {
        id: 'stage-3-3',
        stageId: 3,
        order: 3,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 20 & 35 (tr. 25, 40)',
        title: 'Bạn ca (k) & quờ (qu)',
        subtitle: 'Ghép ngay: kẻ · quà',
        focusPhonemes: ['k', 'qu'],
        targetWords: ['kẻ', 'quà'],
        traceLetter: 'k',
        recommendedAges: ['5-6'],
      },
      {
        id: 'stage-3-4',
        stageId: 3,
        order: 4,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 26, 33, 36 (tr. 31, 38, 41)',
        title: 'Âm chờ · phờ · giờ (gi)',
        subtitle: 'Ghép ngay: chó · phở · gì',
        focusPhonemes: ['ch', 'ph', 'gi'],
        targetWords: ['chó', 'phở', 'gì'],
        traceLetter: 'p',
        recommendedAges: ['4-5', '5-6'],
        anchorLadders: [
          {
            targetToken: 'ch',
            phrase: 'chú chó',
            syllable: 'chó',
            focusUnit: 'ch',
            role: 'digraph',
            applicationWords: ['chó', 'phở', 'gì'],
          },
          {
            targetToken: 'ph',
            phrase: 'bát phở',
            syllable: 'phở',
            focusUnit: 'ph',
            role: 'digraph',
            applicationWords: ['phở', 'gì', 'chó'],
          },
        ],
        applicationWords: ['chó', 'phở', 'gì'],
      },
    ],
  },
  {
    id: 4,
    slug: 'chang-4-van-xuoi-van-khep',
    volume: 1,
    sgkReference: 'SGK Tập 1 (1990) Phần Vần Bài 42–80 (tr. 47–119)',
    title: 'Chặng 4: Phần Vần Tập 1 & Cặp Vần Song Sinh',
    subtitle: 'am, eo, anh, en, ăp, ông, ao, ơi · im/um · iu/ưu',
    ageHint: 'Tập 1 · Phù hợp bé 5–6 tuổi',
    accentToken: 'bamboo',
    guidebookSummary:
      'Đánh vần phần vần trước (a-mờ-am) rồi ráp âm đầu (cờ-am-cam) theo đúng quy ước tr. 122 SGK 1990, học theo cặp vần đối sánh (im/um Bài 53, iu/ưu Bài 63) kèm thơ ứng dụng "Hè về trên quê em".',
    guidebookTips: [
      'Đọc nhịp nhàng 2 chặng: đánh vần vần → ghép âm đầu và thanh điệu.',
      'Vần khép như ắp trong "cặp" chỉ đi với dấu sắc hoặc dấu nặng.',
    ],
    lessons: [
      {
        id: 'stage-4-1',
        stageId: 4,
        order: 1,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 49 & 60',
        title: 'Vần am · eo · anh',
        subtitle: 'Ghép ngay: cam · mèo · bánh',
        focusPhonemes: ['am', 'eo', 'anh'],
        targetWords: ['cam', 'mèo', 'bánh'],
        traceLetter: 'c',
        recommendedAges: ['5-6'],
        anchorLadders: [
          {
            targetToken: 'am',
            phrase: 'quả cam',
            syllable: 'cam',
            focusUnit: 'am',
            role: 'rime',
            illustrationKey: 'cam',
            applicationWords: ['cam', 'mèo', 'bánh'],
          },
          {
            targetToken: 'eo',
            phrase: 'con mèo',
            syllable: 'mèo',
            focusUnit: 'eo',
            role: 'rime',
            illustrationKey: 'meo',
            applicationWords: ['mèo', 'bánh', 'cam'],
          },
        ],
        applicationWords: ['cam', 'mèo', 'bánh'],
      },
      {
        id: 'stage-4-2',
        stageId: 4,
        order: 2,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 46, 74',
        title: 'Vần en · ăp · ông',
        subtitle: 'Ghép ngay: đèn · cặp · hồng',
        focusPhonemes: ['en', 'ăp', 'ông'],
        targetWords: ['đèn', 'cặp', 'hồng'],
        traceLetter: 'đ',
        recommendedAges: ['5-6'],
      },
      {
        id: 'stage-4-3',
        stageId: 4,
        order: 3,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 57 & 60',
        title: 'Vần ao · ơi',
        subtitle: 'Ghép ngay: sao · trời',
        focusPhonemes: ['ao', 'ơi'],
        targetWords: ['sao', 'trời'],
        traceLetter: 's',
        recommendedAges: ['5-6'],
      },
      {
        id: 'stage-4-4',
        stageId: 4,
        order: 4,
        kind: 'standard',
        sgkBadge: 'SGK Tập 1 · Bài 53 & 63 (tr. 66–67, 86–87)',
        title: 'Cặp Vần im/um · iu/ưu',
        subtitle: 'Ghép ngay: chim · chùm · rìu · cừu & thơ Hè về',
        focusPhonemes: ['im', 'um', 'iu', 'ưu'],
        targetWords: ['chim', 'chùm', 'rìu', 'cừu'],
        traceLetter: 'u',
        recommendedAges: ['5-6'],
        readingPassageId: 'he-ve',
        reviewMatrixId: 'matrix-tap1-bai79',
        anchorLadders: [
          {
            targetToken: 'im',
            phrase: 'tổ chim',
            syllable: 'chim',
            focusUnit: 'im',
            role: 'rime',
            illustrationKey: 'tre',
            applicationWords: ['chim', 'chùm', 'tim tím'],
          },
          {
            targetToken: 'ưu',
            phrase: 'con cừu',
            syllable: 'cừu',
            focusUnit: 'ưu',
            role: 'rime',
            illustrationKey: 'bo',
            applicationWords: ['cừu', 'rìu', 'um tùm'],
          },
        ],
        applicationWords: ['chim', 'chùm', 'rìu', 'cừu'],
      },
    ],
  },
  {
    id: 5,
    slug: 'chang-5-nguyen-am-doi',
    volume: 2,
    sgkReference: 'SGK Tập 2 (1996) Bài 91–119 (đặc biệt #p=19 Bài 96)',
    title: 'Chặng 5: Vần Đôi & Âm Đệm Tập 2',
    subtitle: 'oa, uôi, ươi, ươp, iêu/yêu (#p=19), iêt/yêt, iêng, uyên',
    ageHint: 'Tập 2 · Phù hợp bé 5–6 tuổi',
    accentToken: 'plum',
    guidebookSummary:
      'Bước sang SGK Tiếng Việt 1 Tập Hai (1996): chinh phục cặp vần song sinh kinh điển Bài 96 iêu/yêu (cánh diều · yêu bé · thơ Em yêu cô giáo), Bài 97 iêt/yêt và các vần dài đẹp nhất Tiếng Việt.',
    guidebookTips: [
      'Quy tắc Tập 2 Bài 96 (#p=19): Có âm đầu dùng iêu (cánh diều, chiếc chiếu), đứng một mình dùng yêu (yêu bé, yêu quý cha mẹ).',
      'Với nguyên âm đôi iê, uô, ươ, dấu thanh luôn đặt ở chữ cái thứ hai (chuối, bưởi, mướp, diều).',
    ],
    lessons: [
      {
        id: 'stage-5-1',
        stageId: 5,
        order: 1,
        kind: 'standard',
        sgkBadge: 'SGK Tập 2 · Bài 100, 104, 109',
        title: 'Vần oa · uôi · ươi',
        subtitle: 'Ghép ngay: hoa · chuối · bưởi',
        focusPhonemes: ['oa', 'uôi', 'ươi'],
        targetWords: ['hoa', 'chuối', 'bưởi'],
        traceLetter: 'b',
        recommendedAges: ['5-6'],
      },
      {
        id: 'stage-5-2',
        stageId: 5,
        order: 2,
        kind: 'standard',
        sgkBadge: 'SGK Tập 2 · Bài 93, 102, 106',
        title: 'Vần ươp · uông · iên',
        subtitle: 'Ghép ngay: mướp · chuông · kiến',
        focusPhonemes: ['ươp', 'uông', 'iên'],
        targetWords: ['mướp', 'chuông', 'kiến'],
        traceLetter: 't',
        recommendedAges: ['5-6'],
      },
      {
        id: 'stage-5-4',
        stageId: 5,
        order: 3,
        kind: 'standard',
        sgkBadge: 'SGK Tập 2 · Bài 96–97 (tr. 34–37)',
        title: 'Cặp Vần Song Sinh iêu/yêu · iêt/yêt',
        subtitle: 'cánh diều · yêu bé · tập viết & thơ Em yêu cô giáo',
        focusPhonemes: ['iêu', 'yêu', 'iêt'],
        targetWords: ['diều', 'yêu', 'viết'],
        traceLetter: 'y',
        recommendedAges: ['5-6'],
        readingPassageId: 'em-yeu-co-giao',
        reviewMatrixId: 'matrix-tap2-bai95',
        anchorLadders: [
          {
            targetToken: 'iêu',
            phrase: 'cánh diều',
            syllable: 'diều',
            focusUnit: 'iêu',
            role: 'rime',
            applicationWords: ['diều', 'chiếc chiếu', 'thiếu niên'],
          },
          {
            targetToken: 'yêu',
            phrase: 'yêu bé',
            syllable: 'yêu',
            focusUnit: 'yêu',
            role: 'rime',
            illustrationKey: 'nha',
            applicationWords: ['yêu', 'yêu quý cha mẹ', 'kính yêu ông bà'],
          },
        ],
        applicationWords: ['diều', 'yêu', 'viết'],
      },
      {
        id: 'stage-5-3',
        stageId: 5,
        order: 4,
        kind: 'standard',
        sgkBadge: 'SGK Tập 2 · Bài 98 & 119 (tr. 38, 80)',
        title: 'Thử Thách Lớp 1: giếng · quyển · thuyền',
        subtitle: 'Làm chủ lược i sau gi và vần đệm uyên',
        focusPhonemes: ['iêng', 'uyên'],
        targetWords: ['giếng', 'quyển', 'thuyền'],
        traceLetter: 'q',
        recommendedAges: ['5-6'],
      },
    ],
  },
  {
    id: 6,
    slug: 'chang-6-tap-doc-cau-do',
    volume: 2,
    sgkReference: 'SGK Tập 2 (1996) Phần Tập đọc & Câu đố (tr. 91–138)',
    title: 'Chặng 6: Tập Đọc Thơ, Đồng Dao & Câu Đố',
    subtitle: 'Cái Bống · Chim Sâu · Trăng Sáng Sân Nhà Em · Đố Em',
    ageHint: 'Tập 2 · Sẵn sàng đọc trơn Lớp 1',
    accentToken: 'jade',
    guidebookSummary:
      'Chặng về đích lấy cảm hứng trực tiếp từ phần Tập đọc & Câu đố kinh điển của SGK Tiếng Việt 1 Tập Hai (1996): bé chạm từng tiếng trong bài thơ để nghe đánh vần trực tiếp, săn tiếng mang vần và giải câu đố dân gian.',
    guidebookTips: [
      'Cho bé bấm "Nghe cô đọc cả bài" trước, sau đó chạm vào từng tiếng bé thích để xem cách đánh vần từng bước.',
      'Khen bé khi bé tự tìm ra tiếng mang vần và tự trả lời câu hỏi "?" cuối bài thơ.',
    ],
    lessons: [
      {
        id: 'stage-6-1',
        stageId: 6,
        order: 1,
        kind: 'reading',
        sgkBadge: 'SGK Tập 2 · Tập đọc Bài 14 (tr. 107)',
        title: 'Đồng Dao: Cái Bống',
        subtitle: 'Săn vần ong · ông · ơn · eo & đọc hiểu cùng Bống',
        focusPhonemes: ['ong', 'ông', 'ơn', 'eo'],
        targetWords: ['bánh', 'hồng', 'mèo'],
        traceLetter: 'b',
        recommendedAges: ['5-6'],
        readingPassageId: 'cai-bong',
      },
      {
        id: 'stage-6-2',
        stageId: 6,
        order: 2,
        kind: 'reading',
        sgkBadge: 'SGK Tập 2 · Tập đọc Bài 29 (tr. 126)',
        title: 'Thơ: Chim Sâu (Phong Thu)',
        subtitle: 'Săn vần im · ăt · ươi & kể chuyện Chim sâu giúp lá',
        focusPhonemes: ['im', 'ăt', 'ươi'],
        targetWords: ['chim', 'diều', 'yêu'],
        traceLetter: 'c',
        recommendedAges: ['5-6'],
        readingPassageId: 'chim-sau',
      },
      {
        id: 'stage-6-3',
        stageId: 6,
        order: 3,
        kind: 'reading',
        sgkBadge: 'SGK Tập 2 · Tập đọc Bài 30 (tr. 127)',
        title: 'Thơ: Trăng Sáng Sân Nhà Em',
        subtitle: 'Thơ Trần Đăng Khoa · vần ăng · ang · en',
        focusPhonemes: ['ăng', 'ang', 'en'],
        targetWords: ['trăng', 'sao', 'đèn'],
        traceLetter: 't',
        recommendedAges: ['5-6'],
        readingPassageId: 'trang-sang',
      },
    ],
  },
];

export function findLessonById(lessonId: string): MicroLesson | undefined {
  for (const stage of CURRICULUM_STAGES) {
    const found = stage.lessons.find((l) => l.id === lessonId);
    if (found) return found;
  }
  const sgk = findSgkLessonById(lessonId);
  return sgk ? toMicroLesson(sgk) : undefined;
}

export function findWordItem(word: string): WordItem | undefined {
  const norm = word.normalize('NFC').trim().toLowerCase();
  return WORD_BANK.find((w) => w.word === norm);
}

export const TONE_PLAYGROUND_BASES = ['ba', 'ma', 'ca', 'bo', 'co', 'la', 'me'] as const;

export interface TonePlaygroundSyllable {
  key: string;
  base: string;
  toneId: ToneId;
  word: string;
  ttsText: string;
}

let cachedToneExtra: readonly TonePlaygroundSyllable[] | null = null;
let cachedToneWordMap: ReadonlyMap<string, string> | null = null;

/** Returns the 32 Tone Playground syllables (7 bases x 6 tones) not already in WORD_BANK */
export function getTonePlaygroundExtraSyllables(): readonly TonePlaygroundSyllable[] {
  if (cachedToneExtra) return cachedToneExtra;
  const list: TonePlaygroundSyllable[] = [];
  for (const base of TONE_PLAYGROUND_BASES) {
    for (const tone of TONE_CATALOG) {
      const word = applyToneToSyllable(base, tone.id);
      if (!findWordItem(word)) {
        const sp = spellSyllable(word);
        list.push({
          key: `tone-spell/${base}-${tone.id}`,
          base,
          toneId: tone.id,
          word,
          ttsText: sp.ttsText,
        });
      }
    }
  }
  cachedToneExtra = list;
  return list;
}

/** Resolves pre-rendered spelling audio key for any core word or Tone Playground syllable */
export function getSpellAudioKeyForWord(word: string): string | null {
  const norm = word.normalize('NFC').trim().toLowerCase();
  const coreItem = findWordItem(norm);
  if (coreItem) return `spell/${coreItem.slug}`;
  if (!cachedToneWordMap) {
    const map = new Map<string, string>();
    for (const entry of getTonePlaygroundExtraSyllables()) {
      map.set(entry.word, entry.key);
    }
    cachedToneWordMap = map;
  }
  return cachedToneWordMap.get(norm) ?? null;
}

export function getRecommendedStartStage(ageYears: number): number {
  if (ageYears <= 4) return 1;
  if (ageYears === 5) return 2;
  return 3;
}
