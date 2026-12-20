import type { AnchorLadder, SgkFullLesson } from './types.ts';

type LadderSeed = [
  targetToken: string,
  phrase: string,
  syllable: string,
  role: AnchorLadder['role'],
  illustrationKey?: string,
];

interface RawLessonSeed {
  n: number;
  sec: string;
  p: string;
  kind: SgkFullLesson['kind'];
  title: string;
  subtitle: string;
  focus: string[];
  ladders: LadderSeed[];
  words: string[];
  lines?: string[];
  trace: string;
  matrixId?: string;
  readingId?: string;
}

function hydrateTap2(seeds: readonly RawLessonSeed[]): SgkFullLesson[] {
  return seeds.map((s) => ({
    id: `sgk-${String(s.n).padStart(3, '0')}`,
    lessonNumber: s.n,
    volume: 2,
    sectionId: s.sec,
    pageRange: s.p,
    kind: s.kind,
    title: s.title,
    subtitle: s.subtitle,
    focusItems: s.focus,
    anchorLadders: s.ladders.map(([targetToken, phrase, syllable, role, illustrationKey]) => ({
      targetToken,
      phrase,
      syllable,
      focusUnit: targetToken,
      role,
      illustrationKey,
      applicationWords: s.words.slice(0, 4),
    })),
    applicationWords: s.words,
    readingLines: s.lines,
    traceLetter: s.trace,
    reviewMatrixId: s.matrixId,
    linkedReadingId: s.readingId,
  }));
}

const TAP2_SEEDS: readonly RawLessonSeed[] = [
  // ================= PHẦN 5: BÀI 81–90 (Vần có -nh, -ch, -ng ở cuối) =================
  {
    n: 81, sec: 'sec-5', p: 'tr. 4–5', kind: 'rime',
    title: 'Bài 81: anh', subtitle: 'cây cảnh · quả chanh · hộp bánh · con cánh cam',
    focus: ['anh'], ladders: [['anh', 'hộp bánh', 'bánh', 'rime', 'banh-mi']],
    words: ['cảnh', 'chanh', 'bánh', 'xanh'], lines: ['Còn bé, em mặc áo xanh', 'Khi lớn như anh, em mặc áo đỏ. (quả gì?)'], trace: 'a',
  },
  {
    n: 82, sec: 'sec-5', p: 'tr. 6–7', kind: 'rime',
    title: 'Bài 82: ênh · inh', subtitle: 'cầu bập bênh · học sinh · bình minh · xinh xắn',
    focus: ['ênh', 'inh'], ladders: [['ênh', 'bập bênh', 'bênh', 'rime'], ['inh', 'học sinh', 'sinh', 'rime']],
    words: ['bênh', 'sinh', 'kênh', 'xinh'], lines: ['Con kênh xanh xanh', 'Đẹp ánh bình minh', 'Có nhịp cầu xinh', 'Nối đôi bờ cỏ.'], trace: 'i',
  },
  {
    n: 83, sec: 'sec-5', p: 'tr. 8–9', kind: 'rime',
    title: 'Bài 83: ach', subtitle: 'lò gạch · cặp sách · vở sạch chữ đẹp',
    focus: ['ach'], ladders: [['ach', 'lò gạch', 'gạch', 'rime']],
    words: ['gạch', 'sách', 'khách', 'sạch'], lines: ['Nhà sạch thì mát, bát sạch ngon cơm.', 'Đói cho sạch, rách cho thơm.'], trace: 'c',
  },
  {
    n: 84, sec: 'sec-5', p: 'tr. 10–11', kind: 'rime',
    title: 'Bài 84: êch · ich', subtitle: 'con ếch · tờ lịch · cổ tích · vở kịch',
    focus: ['êch', 'ich'], ladders: [['êch', 'con ếch', 'ếch', 'rime'], ['ich', 'tờ lịch', 'lịch', 'rime']],
    words: ['ếch', 'lịch', 'thích', 'chích'], lines: ['Em rất thích con chim chích', 'Đậu cành tre, chim ríu rít hót em nghe.'], trace: 'ê',
  },
  {
    n: 85, sec: 'sec-5', p: 'tr. 12–13', kind: 'review',
    title: 'Bài 85: Ôn tập các vần có nh, ch ở cuối', subtitle: 'anh, ênh, inh, ach, êch, ich',
    focus: ['anh', 'ênh', 'inh', 'ach', 'êch', 'ich'], ladders: [['anh', 'hộp bánh', 'bánh', 'rime', 'banh-mi']],
    words: ['bánh', 'kênh', 'sách', 'ếch', 'lịch'], lines: ['Tích tắc tích tắc! Kim ngắn chỉ giờ, kim dài chỉ phút.', 'Chớ phí một giây, em chăm chỉ học.'], trace: 'h',
  },
  {
    n: 86, sec: 'sec-5', p: 'tr. 14–15', kind: 'rime',
    title: 'Bài 86: ang · eng', subtitle: 'trang sách · cái xẻng · giảng bài · đánh kẻng',
    focus: ['ang', 'eng'], ladders: [['ang', 'trang sách', 'trang', 'rime'], ['eng', 'cái xẻng', 'xẻng', 'rime']],
    words: ['trang', 'xẻng', 'làng', 'kẻng'], lines: ['Đi đâu mà vội mà vàng,', 'Mà vấp phải đá, mà quàng phải dây!'], trace: 'g',
  },
  {
    n: 87, sec: 'sec-5', p: 'tr. 16–17', kind: 'rime',
    title: 'Bài 87: ăng · âng', subtitle: 'búp măng · nhà cao tầng · vầng trăng · vâng lời',
    focus: ['ăng', 'âng'], ladders: [['ăng', 'vầng trăng', 'trăng', 'rime', 'den-long'], ['âng', 'nhà cao tầng', 'tầng', 'rime']],
    words: ['măng', 'trăng', 'tầng', 'vâng'], lines: ['Vâng lời cô giáo, các bạn học sinh xếp hàng vào thăm lăng Bác.'], trace: 'ă',
  },
  {
    n: 88, sec: 'sec-5', p: 'tr. 18–19', kind: 'rime',
    title: 'Bài 88: ong · ông', subtitle: 'chùm bóng · bông hồng · chong chóng · con ong',
    focus: ['ong', 'ông'], ladders: [['ong', 'chùm bóng', 'bóng', 'rime'], ['ông', 'bông hồng', 'hồng', 'rime', 'hoa']],
    words: ['bóng', 'hồng', 'ong', 'sông'], lines: ['Trên dòng sông rộng, cầu sắt bắc ngang', 'Ai nấy đều khen: Công nhân tài quá!'], trace: 'ô',
  },
  {
    n: 89, sec: 'sec-5', p: 'tr. 20–21', kind: 'rime',
    title: 'Bài 89: ung · ưng', subtitle: 'bông súng · bánh chưng · thúng thóc · tưng bừng',
    focus: ['ung', 'ưng'], ladders: [['ung', 'bông súng', 'súng', 'rime', 'hoa'], ['ưng', 'bánh chưng', 'chưng', 'rime']],
    words: ['súng', 'chưng', 'thúng', 'rừng'], lines: ['Đêm trung thu, chúng em vui tưng bừng.'], trace: 'u',
  },
  {
    n: 90, sec: 'sec-5', p: 'tr. 22–23', kind: 'review',
    title: 'Bài 90: Ôn tập các vần có ng ở cuối', subtitle: 'ang, ăng, âng, ong, ông, eng, ung, ưng',
    focus: ['ang', 'ăng', 'âng', 'ong', 'ông', 'eng', 'ung', 'ưng'], ladders: [['ông', 'bông hồng', 'hồng', 'rime', 'hoa']],
    words: ['trăng', 'bóng', 'hồng', 'xẻng', 'trứng'], lines: ['Trong đầm gì đẹp bằng sen', 'Lá xanh bông trắng lại chen nhị vàng', 'Gần bùn mà chẳng hôi tanh mùi bùn.'], trace: 'g',
  },

  // ================= PHẦN 6: BÀI 91–108 (Nguyên âm đôi ia/ua/ưa, iê/yê #p=19, uô, ươ) =================
  {
    n: 91, sec: 'sec-6', p: 'tr. 24–25', kind: 'rime',
    title: 'Bài 91: ia · ua · ưa', subtitle: 'cây mía · con cua · dưa hấu · con ngựa',
    focus: ['ia', 'ua', 'ưa'], ladders: [['ia', 'cây mía', 'mía', 'rime'], ['ua', 'con cua', 'cua', 'rime', 'cua']],
    words: ['mía', 'cua', 'rùa', 'dưa', 'dừa'], lines: ['Vỉa than đen óng ánh, bàn tay anh thợ mỏ đem lửa về khắp nơi.'], trace: 'a',
  },
  {
    n: 92, sec: 'sec-6', p: 'tr. 26–27', kind: 'rime',
    title: 'Bài 92: iêc · iêp', subtitle: 'rạp xiếc · thiếp mời · xanh biếc · tiếp khách',
    focus: ['iêc', 'iêp'], ladders: [['iêc', 'rạp xiếc', 'xiếc', 'rime'], ['iêp', 'thiếp mời', 'thiếp', 'rime']],
    words: ['xiếc', 'thiếp', 'biếc', 'tiếp'], lines: ['Chủ nhật, ba má dẫn Hồng đi xem xiếc.'], trace: 'ê',
  },
  {
    n: 93, sec: 'sec-6', p: 'tr. 28–29', kind: 'rime',
    title: 'Bài 93: iên · yên', subtitle: 'đèn điện · yên ngựa · công viên · kiến lửa · chim yến',
    focus: ['iên', 'yên'], ladders: [['iên', 'đàn kiến', 'kiến', 'rime'], ['yên', 'yên ngựa', 'yên', 'rime']],
    words: ['điện', 'kiến', 'yên', 'yến'], lines: ['Trời yên biển lặng, tàu ta ra khơi', 'Đi tìm bãi cá, nhanh nhanh, tàu ơi!'], trace: 'y',
  },
  {
    n: 94, sec: 'sec-6', p: 'tr. 30–31', kind: 'rime',
    title: 'Bài 94: iêm · yêm', subtitle: 'bao diêm · chiếc yếm · lúa chiêm · âu yếm',
    focus: ['iêm', 'yêm'], ladders: [['iêm', 'bao diêm', 'diêm', 'rime'], ['yêm', 'chiếc yếm', 'yếm', 'rime']],
    words: ['diêm', 'yếm', 'liềm', 'kiếm'], lines: ['Đàn kiến chăm chỉ đi kiếm mồi. Chúng tha mồi về tổ để làm của chung.'], trace: 'm',
  },
  {
    n: 95, sec: 'sec-6', p: 'tr. 32–33', kind: 'review',
    title: 'Bài 95: Ôn tập vần ia/ua/ưa & iê/yê', subtitle: 'Sơ đồ nhánh i/u/ư→a, iê→c/p, iê/yê→n/m',
    focus: ['ia', 'ua', 'ưa', 'iên', 'yên', 'iêm', 'yêm'], ladders: [['ua', 'con cua', 'cua', 'rime', 'cua']],
    words: ['mía', 'cua', 'kiến', 'yên', 'yếm'], lines: ['Cái cò đi đón cơn mưa', 'Tối tăm mù mịt ai đưa cò về?'], trace: 'i', matrixId: 'matrix-tap2-bai95',
  },
  {
    n: 96, sec: 'sec-6', p: 'tr. 34–35 (#p=19)', kind: 'rime',
    title: 'Bài 96: iêu · yêu (#p=19)', subtitle: 'cánh diều · yêu bé · chiếc chiếu · thơ Em yêu cô giáo',
    focus: ['iêu', 'yêu'], ladders: [['iêu', 'cánh diều', 'diều', 'rime'], ['yêu', 'yêu bé', 'yêu', 'rime', 'nha']],
    words: ['diều', 'yêu', 'chiếu', 'chiều', 'điều'], lines: ['Em yêu cô giáo', 'Chăm chỉ sớm chiều', 'Dạy bảo mọi điều', 'Cho em khôn lớn.'], trace: 'y', readingId: 'em-yeu-co-giao',
  },
  {
    n: 97, sec: 'sec-6', p: 'tr. 36–37', kind: 'rime',
    title: 'Bài 97: iêt · yêt', subtitle: 'tập viết · Yết Kiêu · Việt Nam · niêm yết',
    focus: ['iêt', 'yêt'], ladders: [['iêt', 'tập viết', 'viết', 'rime'], ['yêt', 'Yết Kiêu', 'yết', 'rime']],
    words: ['viết', 'Việt', 'yết', 'thiết'], lines: ['Đẹp thay sông núi Việt Nam', 'Biển Đông một dải xanh lam cõi bờ.'], trace: 't',
  },
  {
    n: 98, sec: 'sec-6', p: 'tr. 38–39', kind: 'rime',
    title: 'Bài 98: iêng · yêng', subtitle: 'sầu riêng · con yểng · cái giếng · tiếng Việt',
    focus: ['iêng', 'yêng'], ladders: [['iêng', 'giếng nước', 'giếng', 'rime'], ['yêng', 'con yểng', 'yểng', 'rime']],
    words: ['giếng', 'riêng', 'yểng', 'tiếng'], lines: ['Dù ai nói ngả nói nghiêng', 'Lòng ta vẫn vững như kiềng ba chân.'], trace: 'g',
  },
  {
    n: 99, sec: 'sec-6', p: 'tr. 40–41', kind: 'review',
    title: 'Bài 99: Ôn tập iêu/yêu · iêt/yêt · iêng/yêng', subtitle: 'Phân biệt vần có âm đầu iê & đứng riêng yê',
    focus: ['iêu', 'yêu', 'iêt', 'yêt', 'iêng', 'yêng'], ladders: [['iêu', 'cánh diều', 'diều', 'rime']],
    words: ['diều', 'yêu', 'viết', 'giếng', 'yểng'], lines: ['Cánh diều no gió, sáo nó thổi vang', 'Sao trời trôi qua, diều thành trăng vàng...'], trace: 'y', matrixId: 'matrix-tap2-bai95',
  },
  {
    n: 100, sec: 'sec-6', p: 'tr. 42–43', kind: 'rime',
    title: 'Bài 100: uôi · uôm', subtitle: 'quả chuối · cánh buồm · dòng suối · tuổi thơ',
    focus: ['uôi', 'uôm'], ladders: [['uôi', 'quả chuối', 'chuối', 'rime', 'chuoi'], ['uôm', 'cánh buồm', 'buồm', 'rime']],
    words: ['chuối', 'buồm', 'suối', 'tuổi'], lines: ['Muồm muỗm bay cao, cào cào bay thấp', 'Chúng em đuổi bắt trên đồng cỏ xanh.'], trace: 'u',
  },
  {
    n: 101, sec: 'sec-6', p: 'tr. 44–45', kind: 'rime',
    title: 'Bài 101: uôc · uôt', subtitle: 'cái cuốc · tuốt lúa · đôi guốc · con chuột',
    focus: ['uôc', 'uôt'], ladders: [['uôc', 'cái cuốc', 'cuốc', 'rime'], ['uôt', 'con chuột', 'chuột', 'rime']],
    words: ['cuốc', 'tuốt', 'guốc', 'chuột'], lines: ['Chúng em chơi trò mèo đuổi chuột. Ai thua cuộc phải nhảy lò cò.'], trace: 'ô',
  },
  {
    n: 102, sec: 'sec-6', p: 'tr. 46–47', kind: 'rime',
    title: 'Bài 102: uôn · uông', subtitle: 'chuồn chuồn · cái chuông · cuộn chỉ · buồng chuối',
    focus: ['uôn', 'uông'], ladders: [['uôn', 'chuồn chuồn', 'chuồn', 'rime'], ['uông', 'cái chuông', 'chuông', 'rime']],
    words: ['chuồn', 'chuông', 'cuộn', 'uống'], lines: ['Con gì có cánh mà lại biết bơi', 'Ngày xuống ao chơi, đêm về đẻ trứng?'], trace: 'u',
  },
  {
    n: 103, sec: 'sec-6', p: 'tr. 48–49', kind: 'review',
    title: 'Bài 103: Ôn tập các vần có uô ở đầu', subtitle: 'uôi, uôm, uôc, uôt, uôn, uông',
    focus: ['uôi', 'uôm', 'uôc', 'uôt', 'uôn', 'uông'], ladders: [['uôi', 'quả chuối', 'chuối', 'rime', 'chuoi']],
    words: ['chuối', 'buồm', 'chuột', 'chuông'], lines: ['Con mèo mà trèo cây cau,', 'Hỏi thăm chú chuột đi đâu vắng nhà?'], trace: 'u',
  },
  {
    n: 104, sec: 'sec-6', p: 'tr. 50–51', kind: 'rime',
    title: 'Bài 104: ươi · ươu', subtitle: 'quả bưởi · con hươu · tươi cười · chim khướu',
    focus: ['ươi', 'ươu'], ladders: [['ươi', 'quả bưởi', 'bưởi', 'rime', 'buoi'], ['ươu', 'con hươu', 'hươu', 'rime']],
    words: ['bưởi', 'hươu', 'tươi', 'cười'], lines: ['Bên bờ suối, đàn hươu đang ăn cỏ tươi. Tiếng khướu hót vang rừng.'], trace: 'ư',
  },
  {
    n: 105, sec: 'sec-6', p: 'tr. 52–53', kind: 'rime',
    title: 'Bài 105: ươc · ươt', subtitle: 'rước đèn · cầu trượt · thược dược · vượt suối',
    focus: ['ươc', 'ươt'], ladders: [['ươc', 'rước đèn', 'rước', 'rime', 'den-long'], ['ươt', 'cầu trượt', 'trượt', 'rime']],
    words: ['rước', 'trượt', 'nước', 'lướt'], lines: ['Ca nô đi trước, ván lướt theo sau', 'Nước tung trắng phau, mặt hồ cuộn sóng.'], trace: 'ơ',
  },
  {
    n: 106, sec: 'sec-6', p: 'tr. 54–55', kind: 'rime',
    title: 'Bài 106: ươm · ươp', subtitle: 'con bướm · quả mướp · Hồ Gươm · cướp cờ',
    focus: ['ươm', 'ươp'], ladders: [['ươm', 'con bướm', 'bướm', 'rime'], ['ươp', 'quả mướp', 'mướp', 'rime']],
    words: ['bướm', 'mướp', 'Gươm', 'lượm'], lines: ['Hồ Gươm là một cảnh đẹp của thủ đô Hà Nội. Giữa hồ có Tháp Rùa.'], trace: 'ư',
  },
  {
    n: 107, sec: 'sec-6', p: 'tr. 56–57', kind: 'rime',
    title: 'Bài 107: ươn · ương', subtitle: 'con vượn · soi gương · vườn rau · mái trường',
    focus: ['ươn', 'ương'], ladders: [['ươn', 'vườn rau', 'vườn', 'rime'], ['ương', 'soi gương', 'gương', 'rime']],
    words: ['vượn', 'gương', 'vườn', 'trường'], lines: ['Trung thu trăng sáng như gương', 'Bác Hồ ngắm cảnh nhớ thương nhi đồng.'], trace: 'ư',
  },
  {
    n: 108, sec: 'sec-6', p: 'tr. 58–59', kind: 'review',
    title: 'Bài 108: Ôn tập các vần có ươ ở đầu', subtitle: 'ươi, ươu, ươc, ươt, ươm, ươp, ươn, ương',
    focus: ['ươi', 'ươu', 'ươc', 'ươt', 'ươm', 'ươp', 'ươn', 'ương'], ladders: [['ươi', 'quả bưởi', 'bưởi', 'rime', 'buoi']],
    words: ['bưởi', 'hươu', 'mướp', 'vườn', 'trường'], lines: ['Mồ hôi mà đổ xuống đồng,', 'Lúa mọc trùng trùng sáng cả đồi nương.'], trace: 'ư',
  },

  // ================= PHẦN 7: BÀI 109–120 (Vần có âm đệm o và u ở đầu) =================
  {
    n: 109, sec: 'sec-7', p: 'tr. 60–61', kind: 'rime',
    title: 'Bài 109: oa · oe', subtitle: 'cái loa · chích chòe · hoa đào · mạnh khỏe',
    focus: ['oa', 'oe'], ladders: [['oa', 'bông hoa', 'hoa', 'rime', 'hoa'], ['oe', 'chích chòe', 'chòe', 'rime']],
    words: ['hoa', 'loa', 'chòe', 'khỏe'], lines: ['Đèn khoe đèn tỏ hơn trăng', 'Đèn ra trước gió còn chăng hỡi đèn?'], trace: 'o',
  },
  {
    n: 110, sec: 'sec-7', p: 'tr. 62–63', kind: 'rime',
    title: 'Bài 110: oai · oan', subtitle: 'điện thoại · mũi khoan · quả xoài · học giỏi toán',
    focus: ['oai', 'oan'], ladders: [['oai', 'quả xoài', 'xoài', 'rime'], ['oan', 'bé ngoan', 'ngoan', 'rime']],
    words: ['xoài', 'ngoại', 'khoan', 'toán'], lines: ['Nghỉ hè, Loan theo má về quê ngoại. Quê Loan có vườn xoài trĩu quả.'], trace: 'o',
  },
  {
    n: 111, sec: 'sec-7', p: 'tr. 64–65', kind: 'rime',
    title: 'Bài 111: oac · oat', subtitle: 'khoác áo · sinh hoạt · đọc lưu loát · phim hoạt họa',
    focus: ['oac', 'oat'], ladders: [['oac', 'áo khoác', 'khoác', 'rime'], ['oat', 'sinh hoạt', 'hoạt', 'rime']],
    words: ['khoác', 'toạc', 'hoạt', 'loát'], lines: ['Nghé rong theo bờ tre, nghểnh tai nghe chim hót', 'Một bóng cò trắng toát lướt giữa nắng mai hồng.'], trace: 'o',
  },
  {
    n: 112, sec: 'sec-7', p: 'tr. 66–67', kind: 'rime',
    title: 'Bài 112: oăn · oăt', subtitle: 'tóc xoăn · chỗ ngoặt · thoăn thoắt · chú bé loắt choắt',
    focus: ['oăn', 'oăt'], ladders: [['oăn', 'tóc xoăn', 'xoăn', 'rime'], ['oăt', 'chỗ ngoặt', 'ngoặt', 'rime']],
    words: ['xoăn', 'ngoặt', 'thoắt', 'loắt'], lines: ['Chú bé loắt choắt, cái xắc xinh xinh', 'Cái chân thoăn thoắt, cái đầu nghênh nghênh.'], trace: 'ă',
  },
  {
    n: 113, sec: 'sec-7', p: 'tr. 68–69', kind: 'rime',
    title: 'Bài 113: oanh · oach', subtitle: 'khoanh bánh · thu hoạch · doanh trại · kế hoạch nhỏ',
    focus: ['oanh', 'oach'], ladders: [['oanh', 'khoanh tay', 'khoanh', 'rime'], ['oach', 'thu hoạch', 'hoạch', 'rime']],
    words: ['khoanh', 'doanh', 'hoạch', 'oạch'], lines: ['Lớp em hoàn thành kế hoạch nhỏ gửi quà các chú bộ đội ngoài đảo xa.'], trace: 'o',
  },
  {
    n: 114, sec: 'sec-7', p: 'tr. 70–71', kind: 'rime',
    title: 'Bài 114: oang · oăng', subtitle: 'khai hoang · con hoẵng · khoang tàu · loăng quăng',
    focus: ['oang', 'oăng'], ladders: [['oang', 'khoang tàu', 'khoang', 'rime'], ['oăng', 'con hoẵng', 'hoẵng', 'rime']],
    words: ['hoang', 'khoang', 'hoẵng', 'ngoẵng'], lines: ['Khi đi buồm nhẹ cánh bay', 'Khi về ăm ắp cá đầy trong khoang.'], trace: 'o',
  },
  {
    n: 115, sec: 'sec-7', p: 'tr. 72–73', kind: 'review',
    title: 'Bài 115: Ôn tập 12 vần có o ở đầu', subtitle: 'oa, oe, oai, oan, oac, oat, oăn, oăt, oăng, oanh, oach, oang',
    focus: ['oa', 'oe', 'oai', 'oan', 'oac', 'oanh', 'oang'], ladders: [['oa', 'bông hoa', 'hoa', 'rime', 'hoa']],
    words: ['hoa', 'xoài', 'khoác', 'khoanh', 'hoang'], lines: ['Trần Quốc Toản ra trận, gươm tuốt vỏ cầm tay', 'Ngựa phi nhanh như bay, lá cờ bay phần phật.'], trace: 'o',
  },
  {
    n: 116, sec: 'sec-7', p: 'tr. 74–75', kind: 'rime',
    title: 'Bài 116: uê · uy', subtitle: 'hoa huệ · tàu thủy · vạn tuế · huy hiệu · lũy tre',
    focus: ['uê', 'uy'], ladders: [['uê', 'hoa huệ', 'huệ', 'rime', 'hoa'], ['uy', 'tàu thủy', 'thủy', 'rime']],
    words: ['huệ', 'Huế', 'thủy', 'lũy'], lines: ['Đường vô xứ Huế quanh quanh', 'Non xanh nước biếc như tranh họa đồ.'], trace: 'u',
  },
  {
    n: 117, sec: 'sec-7', p: 'tr. 76–77', kind: 'rime',
    title: 'Bài 117: uơ · uân', subtitle: 'voi huơ vòi · huân chương · mùa xuân · tuần tra',
    focus: ['uơ', 'uân'], ladders: [['uơ', 'voi huơ vòi', 'huơ', 'rime'], ['uân', 'mùa xuân', 'xuân', 'rime']],
    words: ['huơ', 'xuân', 'huân', 'tuần'], lines: ['Mùa xuân là Tết trồng cây,', 'Làm cho đất nước càng ngày càng xuân.'], trace: 'u',
  },
  {
    n: 118, sec: 'sec-7', p: 'tr. 78–79', kind: 'rime',
    title: 'Bài 118: uât · uây', subtitle: 'sản xuất · ngoe nguẩy · kỉ luật · khuấy nước',
    focus: ['uât', 'uây'], ladders: [['uât', 'sản xuất', 'xuất', 'rime'], ['uây', 'khuấy nước', 'khuấy', 'rime']],
    words: ['xuất', 'luật', 'khuất', 'khuấy'], lines: ['Mặt trời khuất sau rặng núi. Nhà nhà lại sum họp bên bếp lửa hồng.'], trace: 'u',
  },
  {
    n: 119, sec: 'sec-7', p: 'tr. 80–81', kind: 'rime',
    title: 'Bài 119: uyên · uyêt', subtitle: 'chim vành khuyên · duyệt binh · đi thuyền · trăng khuyết',
    focus: ['uyên', 'uyêt'], ladders: [['uyên', 'con thuyền', 'thuyền', 'rime'], ['uyêt', 'đẹp tuyệt vời', 'tuyệt', 'rime']],
    words: ['thuyền', 'khuyên', 'quyển', 'duyệt', 'tuyệt'], lines: ['Đi thuyền trong vịnh Hạ Long, thấy cảnh núi non đẹp tuyệt vời.'], trace: 'q',
  },
  {
    n: 120, sec: 'sec-7', p: 'tr. 82–83', kind: 'review',
    title: 'Bài 120: Ôn tập 8 vần có u ở đầu', subtitle: 'uê, uy, uơ, uân, uât, uây, uyên, uyêt',
    focus: ['uê', 'uy', 'uơ', 'uân', 'uât', 'uây', 'uyên', 'uyêt'], ladders: [['uyên', 'con thuyền', 'thuyền', 'rime']],
    words: ['huệ', 'thủy', 'xuân', 'thuyền', 'tuyệt'], lines: ['Sân nhà em sáng quá, nhờ ánh trăng sáng ngời', 'Những hôm nào trăng khuyết, trông giống con thuyền trôi.'], trace: 'u',
  },

  // ================= PHẦN 8: BÀI 121–125 (Vần ít dùng & Ôn luyện bước vào Tập đọc) =================
  {
    n: 121, sec: 'sec-8', p: 'tr. 84–85', kind: 'rare_rimes',
    title: 'Bài 121: 10 Vần ít dùng có o ở đầu', subtitle: 'oay, oam, oao, oăc, oăm, oen, oeo, oet, oong, ooc',
    focus: ['oay', 'oam', 'oao', 'oăc', 'oăm', 'oen', 'oeo', 'oet', 'oong', 'ooc'],
    ladders: [
      ['oay', 'viết ngoáy', 'ngoáy', 'rime'],
      ['oeo', 'ngoằn ngoèo', 'ngoèo', 'rime'],
    ],
    words: ['ngoáy', 'ngoạm', 'ngoắc', 'nhoẻn', 'ngoèo', 'xoẹt', 'goòng', 'soóc'],
    lines: [
      'oay — Không nên viết ngoáy.',
      'oam — Cần cẩu ngoạm kiện hàng.',
      'oao — Mèo kêu ngoao ngoao.',
      'oăc — Cái đầu ngúc ngoắc.',
      'oăm — Giếng khoan sâu hoắm.',
      'oen — Bé nhoẻn miệng cười.',
      'oeo — Con đường ngoằn ngoèo.',
      'oet — Máy cưa chạy xoèn xoẹt.',
      'oong — Xe goòng chở than.',
      'ooc — Bé mặc quần soóc.',
    ],
    trace: 'o',
  },
  {
    n: 122, sec: 'sec-8', p: 'tr. 86–87', kind: 'rare_rimes',
    title: 'Bài 122: 8 Vần ít dùng có u ở đầu', subtitle: 'uya, uyu, uyt, uynh, uych, uâng, uênh, uêch',
    focus: ['uya', 'uyu', 'uyt', 'uynh', 'uych', 'uâng', 'uênh', 'uêch'],
    ladders: [
      ['uyu', 'khúc khuỷu', 'khuỷu', 'rime'],
      ['uynh', 'phụ huynh', 'huynh', 'rime'],
    ],
    words: ['khuya', 'khuỷu', 'huýt', 'huynh', 'huỵch', 'khuâng', 'huênh', 'nguệch'],
    lines: [
      'uya — Mẹ thức khuya vá áo.',
      'uyu — Đường đi khúc khuỷu.',
      'uyt — Bé tập huýt sáo.',
      'uynh — Phụ huynh đi họp.',
      'uych — Các em chạy huỳnh huỵch.',
      'uâng — Bâng khuâng tiễn bạn đi xa.',
      'uênh — Chớ nói huênh hoang.',
      'uêch — Chữ viết nguệch ngoạc.',
    ],
    trace: 'u',
  },
  {
    n: 123, sec: 'sec-8', p: 'tr. 88', kind: 'review',
    title: 'Bài 123: Ôn luyện — Tổ quốc Việt Nam', subtitle: 'Đọc trơn thơ về vẻ đẹp quê hương',
    focus: ['ươc', 'iêt', 'ươi'], ladders: [['iêt', 'Việt Nam', 'Việt', 'rime']],
    words: ['Việt', 'nước', 'xanh', 'thuyền'],
    lines: [
      'Đẹp vô cùng Tổ quốc ta ơi!',
      'Rừng cọ đồi chè, đồng xanh ngào ngạt',
      'Nắng chói sông Lô, hò ô tiếng hát',
      'Chuyến phà dào dạt bến nước Bình Ca...',
    ],
    trace: 'v',
  },
  {
    n: 124, sec: 'sec-8', p: 'tr. 89', kind: 'review',
    title: 'Bài 124: Ôn luyện — Năm điều Bác Hồ dạy', subtitle: 'Luyện đọc trơn & ghi nhớ 5 điều Bác Hồ dạy',
    focus: ['yêu', 'âp', 'ông'], ladders: [['yêu', 'yêu Tổ quốc', 'yêu', 'rime', 'nha']],
    words: ['yêu', 'tốt', 'học', 'đẹp'],
    lines: [
      'Năm điều Bác Hồ dạy:',
      '1. Yêu Tổ quốc, yêu đồng bào',
      '2. Học tập tốt, lao động tốt',
      '3. Đoàn kết tốt, kỉ luật tốt',
      '4. Giữ gìn vệ sinh thật tốt',
      '5. Khiêm tốn, thật thà, dũng cảm.',
    ],
    trace: 'h',
  },
  {
    n: 125, sec: 'sec-8', p: 'tr. 90', kind: 'review',
    title: 'Bài 125: Ôn luyện — Bài ca về trái đất', subtitle: 'Hoàn tất 125 bài học vần, bước vào 36 bài Tập đọc!',
    focus: ['ai', 'ât', 'ương'], ladders: [['ai', 'trái đất', 'trái', 'rime']],
    words: ['trái', 'đất', 'chim', 'biển'],
    lines: [
      'Trái đất này là của chúng mình',
      'Quả bóng xanh bay giữa trời xanh',
      'Bồ câu ơi, tiếng chim gù thương mến',
      'Hải âu ơi, cánh chim vờn sóng biển',
      'Cùng bay nào, cho trái đất quay!',
    ],
    trace: 't',
  },
];

export const SGK_TAP2_LESSONS: readonly SgkFullLesson[] = hydrateTap2(TAP2_SEEDS);
