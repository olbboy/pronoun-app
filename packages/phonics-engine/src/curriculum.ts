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

  // Stage 4: Compound Rimes & Checked Rimes
  { slug: 'cam', word: 'cam', category: 'Thức ăn', meaning: 'Quả cam mọng nước ngọt lành', sentence: 'Mẹ vắt nước cam tươi cho bé uống.', stage: 4, ageBand: '5-6', illustrationKey: 'cam' },
  { slug: 'meo-huyen', word: 'mèo', category: 'Động vật', meaning: 'Chú mèo mướp cuộn tròn ngủ trưa', sentence: 'Mèo con kêu meo meo thật dịu dàng.', stage: 4, ageBand: '5-6', illustrationKey: 'meo' },
  { slug: 'banh-sac', word: 'bánh', category: 'Thức ăn', meaning: 'Ổ bánh mì vàng giòn thơm bơ', sentence: 'Sáng nay bé ăn bánh mì giòn rụm.', stage: 4, ageBand: '5-6', illustrationKey: 'banh-mi' },
  { slug: 'den-huyen', word: 'đèn', category: 'Đồ vật', meaning: 'Chiếc đèn lồng đỏ rực đêm rằm', sentence: 'Bé cầm đèn lồng đi rước trăng thu.', stage: 4, ageBand: '5-6', illustrationKey: 'den-long' },
  { slug: 'cap-nang', word: 'cặp', category: 'Đồ vật', meaning: 'Chiếc cặp sách xinh đi lớp một', sentence: 'Bé tự soạn sách vở vào chiếc cặp nhỏ.', stage: 4, ageBand: '5-6' },
  { slug: 'hong-huyen', word: 'hồng', category: 'Thiên nhiên', meaning: 'Đóa hoa hồng thơm ngát sân vườn', sentence: 'Bông hoa hồng nở rộ sáng sớm nay.', stage: 4, ageBand: '5-6', illustrationKey: 'hoa' },
  { slug: 'sao', word: 'sao', category: 'Thiên nhiên', meaning: 'Ngôi sao vàng tỏa sáng bầu trời', sentence: 'Bé nhận được ba ngôi sao lấp lánh.', stage: 4, ageBand: '5-6', illustrationKey: 'mat-troi' },
  { slug: 'troi-huyen', word: 'trời', category: 'Thiên nhiên', meaning: 'Ông mặt trời tỏa nắng ấm áp', sentence: 'Ông mặt trời mỉm cười chào ngày mới.', stage: 4, ageBand: '5-6', illustrationKey: 'mat-troi' },

  // Stage 5: Diphthongs, Glides & Pre-Grade-1 Mastery
  { slug: 'hoa', word: 'hoa', category: 'Thiên nhiên', meaning: 'Bông hoa tươi sắc màu rực rỡ', sentence: 'Bé tưới nước cho khóm hoa trước nhà.', stage: 5, ageBand: '5-6', illustrationKey: 'hoa' },
  { slug: 'chuoi-sac', word: 'chuối', category: 'Thức ăn', meaning: 'Nải chuối chín vàng ngọt thơm', sentence: 'Bé ăn một quả chuối chín mỗi chiều.', stage: 5, ageBand: '5-6', illustrationKey: 'chuoi' },
  { slug: 'buoi-hoi', word: 'bưởi', category: 'Thức ăn', meaning: 'Quả bưởi tròn thơm mùi vỏ xanh', sentence: 'Bà tách múi bưởi ngọt mời cả nhà.', stage: 5, ageBand: '5-6', illustrationKey: 'buoi' },
  { slug: 'muop-sac', word: 'mướp', category: 'Thức ăn', meaning: 'Giàn mướp xanh nở hoa vàng tươi', sentence: 'Vườn nhà bà có giàn mướp trĩu quả.', stage: 5, ageBand: '5-6' },
  { slug: 'gieng-sac', word: 'giếng', category: 'Thiên nhiên', meaning: 'Giếng nước trong mát nơi làng quê', sentence: 'Nước giếng trong veo mát lành.', stage: 5, ageBand: '5-6' },
  { slug: 'quyen-hoi', word: 'quyển', category: 'Đồ vật', meaning: 'Quyển sách tranh nhiều sắc màu', sentence: 'Bé mở quyển truyện tranh tập đánh vần.', stage: 5, ageBand: '5-6' },
  { slug: 'chuong', word: 'chuông', category: 'Đồ vật', meaning: 'Tiếng chuông ngân vang leng keng', sentence: 'Chiếc chuông gió reo vui ngoài hiên.', stage: 5, ageBand: '5-6' },
  { slug: 'kien-sac', word: 'kiến', category: 'Động vật', meaning: 'Chú kiến chăm chỉ đi thành hàng', sentence: 'Đàn kiến nhỏ nối đuôi nhau tha mồi.', stage: 5, ageBand: '5-6' },
];

export const CURRICULUM_STAGES: readonly LearningStage[] = [
  {
    id: 1,
    slug: 'chang-1-mo-dau',
    title: 'Chặng 1: Chữ Đầu Tiên & Ghép Tiếng Ngay',
    subtitle: 'a, b, c, o, ô, ơ, e, ê, d, đ',
    ageHint: 'Phù hợp bé 3–4 tuổi bắt đầu',
    accentToken: 'coral',
    guidebookSummary: 'Theo SGK Kết nối tri thức, bé làm quen các nguyên âm dễ mở khẩu hình và phụ âm nét đơn giản để ghép ngay được các tiếng quen thuộc như ba, bà, cá, bò, bê.',
    guidebookTips: [
      'Luôn đọc theo âm vị (bờ, cờ, dờ, đờ), không đọc tên chữ cái (bê, xê).',
      'Mỗi ngày chỉ cần chơi 1–2 bài nhỏ (5 phút) để giữ sự háo hức tự nhiên.',
    ],
    lessons: [
      {
        id: 'stage-1-1',
        stageId: 1,
        order: 1,
        title: 'Âm a · bờ · cờ',
        subtitle: 'Ghép ngay: ba · bà · cá',
        focusPhonemes: ['a', 'b', 'c'],
        targetWords: ['ba', 'bà', 'cá'],
        traceLetter: 'a',
        recommendedAges: ['3-4', '4-5'],
      },
      {
        id: 'stage-1-2',
        stageId: 1,
        order: 2,
        title: 'Âm o · ô · ơ',
        subtitle: 'Ghép ngay: bò · cỏ · cờ',
        focusPhonemes: ['o', 'ô', 'ơ'],
        targetWords: ['bò', 'cỏ', 'cờ'],
        traceLetter: 'o',
        recommendedAges: ['3-4', '4-5'],
      },
      {
        id: 'stage-1-3',
        stageId: 1,
        order: 3,
        title: 'Âm e · ê · dờ · đờ',
        subtitle: 'Ghép ngay: bé · dê · đỏ',
        focusPhonemes: ['e', 'ê', 'd', 'đ'],
        targetWords: ['bé', 'dê', 'đỏ'],
        traceLetter: 'e',
        recommendedAges: ['3-4', '4-5'],
      },
    ],
  },
  {
    id: 2,
    slug: 'chang-2-thanh-dieu',
    title: 'Chặng 2: 6 Thanh Điệu & Phụ Âm Gần Gũi',
    subtitle: 'm, n, l, g, h, t, v · i, u, ư & 6 dấu thanh',
    ageHint: 'Phù hợp bé 3–5 tuổi',
    accentToken: 'honey',
    guidebookSummary: 'Bé cảm nhận trực quan đường đi lên xuống của 6 thanh điệu qua âm nhạc marimba và mở rộng sang nhóm phụ âm gia đình m, g, l, v.',
    guidebookTips: [
      'Khuyến khích bé đưa ngón tay vẽ theo đường cong dấu sắc đi lên, dấu huyền trượt xuống.',
      'Cho bé thử đổi dấu liên tục trên cùng một tiếng (ba · bà · bá) ở Sân Chơi Thanh Điệu.',
    ],
    lessons: [
      {
        id: 'stage-2-1',
        stageId: 2,
        order: 1,
        title: 'Mẹ · Gà · Lá',
        subtitle: 'Âm mờ · gờ · lờ & dấu sắc, huyền, nặng',
        focusPhonemes: ['m', 'g', 'l'],
        targetWords: ['mẹ', 'gà', 'lá'],
        traceLetter: 'm',
        recommendedAges: ['3-4', '4-5'],
      },
      {
        id: 'stage-2-2',
        stageId: 2,
        order: 2,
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
        title: 'Âm i · u · ư · vờ',
        subtitle: 'Ghép ngay: bi · cua · vịt',
        focusPhonemes: ['i', 'u', 'ư', 'v'],
        targetWords: ['bi', 'cua', 'vịt'],
        traceLetter: 'u',
        recommendedAges: ['4-5'],
      },
    ],
  },
  {
    id: 3,
    slug: 'chang-3-phu-am-ghep',
    title: 'Chặng 3: 11 Phụ Âm Ghép & Quy Tắc Vàng',
    subtitle: 'nh, th, tr, kh, ch, ph, gi, qu & c/k, g/gh, ng/ngh',
    ageHint: 'Phù hợp bé 4–6 tuổi',
    accentToken: 'ocean',
    guidebookSummary: 'Giai đoạn bản lề giúp bé nhận diện hai hoặc ba chữ cái đứng cạnh nhau tạo thành một âm duy nhất và ghi nhớ mẹo "Bộ ba kén bạn e, ê, i".',
    guidebookTips: [
      'Mẹo vàng: Chỉ sau k, gh, ngh mới là e, ê, i (ghế, nghe, kẻ).',
      'Chữ q luôn đi kèm bạn u tạo thành âm đầu quờ (quà, quả).',
    ],
    lessons: [
      {
        id: 'stage-3-1',
        stageId: 3,
        order: 1,
        title: 'Âm nhờ · thờ · trờ',
        subtitle: 'Ghép ngay: nhà · thỏ · tre',
        focusPhonemes: ['nh', 'th', 'tr'],
        targetWords: ['nhà', 'thỏ', 'tre'],
        traceLetter: 'n',
        recommendedAges: ['4-5', '5-6'],
      },
      {
        id: 'stage-3-2',
        stageId: 3,
        order: 2,
        title: 'Phép Màu g/gh · ng/ngh',
        subtitle: 'Ghép ngay: ghế · nghe · khế',
        focusPhonemes: ['gh', 'ngh', 'kh'],
        targetWords: ['ghế', 'nghe', 'khế'],
        traceLetter: 'h',
        recommendedAges: ['4-5', '5-6'],
      },
      {
        id: 'stage-3-3',
        stageId: 3,
        order: 3,
        title: 'Bạn ca (k) & quờ (qu)',
        subtitle: 'Ghép ngay: kẻ · quà',
        focusPhonemes: ['k', 'qu'],
        targetWords: ['kẻ', 'quà'],
        traceLetter: 'k',
        recommendedAges: ['5-6'],
      },
    ],
  },
  {
    id: 4,
    slug: 'chang-4-van-xuoi-van-khep',
    title: 'Chặng 4: Vần Ghép & Vần Khép Chuẩn SGK',
    subtitle: 'am, ao, eo, en, anh, ông, ăp, ơi',
    ageHint: 'Phù hợp bé 5–6 tuổi (Tiền Tiểu học)',
    accentToken: 'bamboo',
    guidebookSummary: 'Bé học cách đánh vần phần vần trước (ví dụ a-mờ-am) rồi mới ráp âm đầu (cờ-am-cam) và làm quen với vần khép bật gọn (-p, -t, -c, -ch).',
    guidebookTips: [
      'Đọc nhịp nhàng 2 chặng: đánh vần vần → ghép âm đầu và thanh điệu.',
      'Vần khép như ắp trong "cặp" chỉ đi với dấu sắc hoặc dấu nặng.',
    ],
    lessons: [
      {
        id: 'stage-4-1',
        stageId: 4,
        order: 1,
        title: 'Vần am · eo · anh',
        subtitle: 'Ghép ngay: cam · mèo · bánh',
        focusPhonemes: ['am', 'eo', 'anh'],
        targetWords: ['cam', 'mèo', 'bánh'],
        traceLetter: 'c',
        recommendedAges: ['5-6'],
      },
      {
        id: 'stage-4-2',
        stageId: 4,
        order: 2,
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
        title: 'Vần ao · ơi',
        subtitle: 'Ghép ngay: sao · trời',
        focusPhonemes: ['ao', 'ơi'],
        targetWords: ['sao', 'trời'],
        traceLetter: 's',
        recommendedAges: ['5-6'],
      },
    ],
  },
  {
    id: 5,
    slug: 'chang-5-nguyen-am-doi',
    title: 'Chặng 5: Nguyên Âm Đôi & Tự Tin Vào Lớp 1',
    subtitle: 'oa, uôi, ươi, ươp, iêng, uyên, uông, iên',
    ageHint: 'Phù hợp bé 5–6 tuổi hoàn thiện',
    accentToken: 'plum',
    guidebookSummary: 'Chinh phục các vần dài đẹp nhất Tiếng Việt (uôi, ươi, ươp, uông) và các trường hợp chính tả đỉnh cao như giếng, quyển, kiến để sẵn sàng đọc trơn sách tranh lớp 1.',
    guidebookTips: [
      'Với nguyên âm đôi iê, uô, ươ, dấu thanh luôn nằm ở chữ cái thứ hai (chuối, bưởi, mướp).',
      'Tiếng "giếng" đọc là i-ê-ngờ-iêng / giờ-iêng-giêng-sắc-giếng!',
    ],
    lessons: [
      {
        id: 'stage-5-1',
        stageId: 5,
        order: 1,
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
        title: 'Vần ươp · uông · iên',
        subtitle: 'Ghép ngay: mướp · chuông · kiến',
        focusPhonemes: ['ươp', 'uông', 'iên'],
        targetWords: ['mướp', 'chuông', 'kiến'],
        traceLetter: 't',
        recommendedAges: ['5-6'],
      },
      {
        id: 'stage-5-3',
        stageId: 5,
        order: 3,
        title: 'Thử Thách Lớp 1: giếng · quyển',
        subtitle: 'Làm chủ quy tắc lược i sau gi và âm đầu quờ',
        focusPhonemes: ['iêng', 'uyên'],
        targetWords: ['giếng', 'quyển'],
        traceLetter: 'q',
        recommendedAges: ['5-6'],
      },
    ],
  },
];

export function findLessonById(lessonId: string): MicroLesson | undefined {
  for (const stage of CURRICULUM_STAGES) {
    const found = stage.lessons.find((l) => l.id === lessonId);
    if (found) return found;
  }
  return undefined;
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
