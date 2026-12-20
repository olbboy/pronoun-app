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

function hydrateTap1(seeds: readonly RawLessonSeed[]): SgkFullLesson[] {
  return seeds.map((s) => ({
    id: `sgk-${String(s.n).padStart(3, '0')}`,
    lessonNumber: s.n,
    volume: 1,
    sectionId: s.sec,
    pageRange: `Bài ${s.n}`,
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

const TAP1_SEEDS: readonly RawLessonSeed[] = [
  // ================= PHẦN 1: BÀI 1–22 (Chữ cái & 6 Dấu thanh đầu tiên) =================
  {
    n: 1, sec: 'sec-1', p: 'tr. 6', kind: 'letter',
    title: 'Bài 1: o', subtitle: 'Gà gáy ò ó o · con bò · chùm nho',
    focus: ['o'], ladders: [['o', 'gà gáy ò ó o', 'bò', 'vowel', 'bo']],
    words: ['bò', 'nho', 'co'], lines: ['Gà trống gáy: ò ó o... o!'], trace: 'o',
  },
  {
    n: 2, sec: 'sec-1', p: 'tr. 7', kind: 'letter',
    title: 'Bài 2: c', subtitle: 'kéo co → co → c · con cò',
    focus: ['c'], ladders: [['c', 'kéo co', 'co', 'consonant']],
    words: ['co', 'cò', 'cỏ'], trace: 'c',
  },
  {
    n: 3, sec: 'sec-1', p: 'tr. 8', kind: 'letter',
    title: 'Bài 3: a', subtitle: 'cái ca → ca → a · bà · quả cà',
    focus: ['a'], ladders: [['a', 'cái ca', 'ca', 'vowel', 'cai-ca']],
    words: ['ca', 'cà', 'bà'], trace: 'a',
  },
  {
    n: 4, sec: 'sec-1', p: 'tr. 9', kind: 'tone',
    title: 'Bài 4: Dấu huyền – Dấu sắc', subtitle: 'ca ○ · cà \\ · cá /',
    focus: ['a', 'c'], ladders: [['a', 'quả cà', 'cà', 'vowel'], ['a', 'con cá', 'cá', 'vowel', 'ca']],
    words: ['ca', 'cà', 'cá', 'có'], lines: ['có cà, có cá'], trace: 'a',
  },
  {
    n: 5, sec: 'sec-1', p: 'tr. 10', kind: 'letter',
    title: 'Bài 5: d · đ', subtitle: 'cặp da · cây đa · con dê · đò',
    focus: ['d', 'đ'], ladders: [['d', 'cặp da', 'da', 'consonant'], ['đ', 'cây đa', 'đa', 'consonant']],
    words: ['da', 'đa', 'đò', 'đá'], lines: ['do, dò, đó · đa, đò, đá'], trace: 'd',
  },
  {
    n: 6, sec: 'sec-1', p: 'tr. 11', kind: 'tone',
    title: 'Bài 6: Dấu hỏi – Dấu ngã – Dấu nặng', subtitle: 'cỏ ? · ngã ~ · cọ •',
    focus: ['o', 'a'], ladders: [['o', 'đám cỏ', 'cỏ', 'vowel'], ['o', 'cây cọ', 'cọ', 'vowel']],
    words: ['đo', 'đò', 'đó', 'đỏ', 'đõ', 'đọ'], lines: ['đo đỏ, dạ'], trace: 'đ',
  },
  {
    n: 7, sec: 'sec-1', p: 'tr. 12', kind: 'review',
    title: 'Bài 7: Ôn tập o, a, c, d, đ & 6 dấu thanh', subtitle: 'Bảng ghép c, d, đ với o, a',
    focus: ['c', 'd', 'đ'], ladders: [['c', 'con cá', 'cá', 'consonant', 'ca']],
    words: ['cỏ', 'cọ', 'da', 'đã', 'cá'], trace: 'c', matrixId: 'matrix-tap1-bai7',
  },
  {
    n: 8, sec: 'sec-1', p: 'tr. 13', kind: 'letter',
    title: 'Bài 8: ô · ơ', subtitle: 'cái ô · lá cờ · cá cờ',
    focus: ['ô', 'ơ'], ladders: [['ô', 'cái ô', 'ô', 'vowel'], ['ơ', 'lá cờ', 'cờ', 'vowel']],
    words: ['cô', 'cờ', 'cổ', 'đỗ'], lines: ['cổ, cớ, dỗ, dở, đỗ · đơ đỡ, cá cờ'], trace: 'ô',
  },
  {
    n: 9, sec: 'sec-1', p: 'tr. 14', kind: 'letter',
    title: 'Bài 9: e · ê', subtitle: 'cái đe · con dế · dễ',
    focus: ['e', 'ê'], ladders: [['e', 'cái đe', 'đe', 'vowel'], ['ê', 'con dế', 'dế', 'vowel']],
    words: ['đe', 'dế', 'dê', 'e'], lines: ['e dè, dế dễ'], trace: 'e',
  },
  {
    n: 10, sec: 'sec-1', p: 'tr. 15', kind: 'letter',
    title: 'Bài 10: i · t', subtitle: 'đi đò · ô tô · tí ti · cá to',
    focus: ['i', 't'], ladders: [['i', 'đi đò', 'đi', 'vowel'], ['t', 'ô tô', 'tô', 'consonant']],
    words: ['đi', 'tô', 'tí', 'to'], lines: ['tí đi ô tô · tí ti, cá to, tổ dế'], trace: 't',
  },
  {
    n: 11, sec: 'sec-1', p: 'tr. 16', kind: 'review',
    title: 'Bài 11: Ôn tập ô, ơ, e, ê, i, t', subtitle: 'Bảng ghép t, d, đ với nguyên âm',
    focus: ['t', 'd', 'đ'], ladders: [['t', 'ô tô', 'tô', 'consonant']],
    words: ['ta', 'to', 'tô', 'tơ', 'đi', 'đò'], lines: ['dì đi đò'], trace: 't', matrixId: 'matrix-tap1-bai7',
  },
  {
    n: 12, sec: 'sec-1', p: 'tr. 17', kind: 'letter',
    title: 'Bài 12: n · m', subtitle: 'ca nô · quả mơ · nơ đỏ',
    focus: ['n', 'm'], ladders: [['n', 'ca nô', 'nô', 'consonant'], ['m', 'quả mơ', 'mơ', 'consonant']],
    words: ['nô', 'mơ', 'mẹ', 'má'], lines: ['tí đi ô tô, má đi ca nô', 'na ná, nơ đỏ, tò mò'], trace: 'm',
  },
  {
    n: 13, sec: 'sec-1', p: 'tr. 18', kind: 'letter',
    title: 'Bài 13: u · ư', subtitle: 'cái đu · củ từ · đu đủ',
    focus: ['u', 'ư'], ladders: [['u', 'cái đu', 'đu', 'vowel'], ['ư', 'củ từ', 'từ', 'vowel']],
    words: ['đu', 'đủ', 'củ', 'từ'], lines: ['má có củ từ · từ từ, tù mù'], trace: 'u',
  },
  {
    n: 14, sec: 'sec-1', p: 'tr. 19', kind: 'letter',
    title: 'Bài 14: y', subtitle: 'cô y tá · y tế · tỉ mỉ',
    focus: ['y'], ladders: [['y', 'cô y tá', 'y', 'vowel']],
    words: ['y', 'tá', 'tế', 'tỉ'], lines: ['tổ y tế có cô y tá', 'tỉ tê, tỉ mỉ'], trace: 'y',
  },
  {
    n: 15, sec: 'sec-1', p: 'tr. 20', kind: 'letter',
    title: 'Bài 15: l', subtitle: 'cái lọ · lá cờ đỏ · lá đa',
    focus: ['l'], ladders: [['l', 'cái lọ', 'lọ', 'consonant']],
    words: ['lọ', 'lá', 'lê', 'lờ'], lines: ['tí có lá cờ đỏ · lơ là, lí lẽ, lá đa'], trace: 'l',
  },
  {
    n: 16, sec: 'sec-1', p: 'tr. 21', kind: 'letter',
    title: 'Bài 16: b', subtitle: 'ba ba · bò · bê · bà bế bé',
    focus: ['b'], ladders: [['b', 'ba ba', 'ba', 'consonant'], ['b', 'con bò', 'bò', 'consonant', 'bo']],
    words: ['ba', 'bà', 'bé', 'bò', 'bê'], lines: ['bà bế bé · bé bá cổ bà · bé bi bô'], trace: 'b',
  },
  {
    n: 17, sec: 'sec-1', p: 'tr. 22', kind: 'review',
    title: 'Bài 17: Ôn tập u, ư, y, n, m, l, b', subtitle: 'Ghép n, m, l, b với các nguyên âm',
    focus: ['n', 'm', 'l', 'b'], ladders: [['b', 'viên bi', 'bi', 'consonant']],
    words: ['bi', 'ba', 'mẹ', 'lá', 'nụ'], lines: ['y tế, y tá, y bạ · bé có bi'], trace: 'b',
  },
  {
    n: 18, sec: 'sec-1', p: 'tr. 23', kind: 'letter',
    title: 'Bài 18: v', subtitle: 'tò vò · ve vẻ vè ve · vỗ về',
    focus: ['v'], ladders: [['v', 'tò vò', 'vò', 'consonant']],
    words: ['vò', 've', 'vỗ', 'về'], lines: ['ve vẻ vè ve · ong vò vẽ · vỗ về, vi vu'], trace: 'v',
  },
  {
    n: 19, sec: 'sec-1', p: 'tr. 24', kind: 'letter',
    title: 'Bài 19: h', subtitle: 'con hổ · tu hú · hè về',
    focus: ['h'], ladders: [['h', 'con hổ', 'hổ', 'consonant']],
    words: ['hổ', 'hè', 'hú', 'hò'], lines: ['hè về có tu hú · hả hê, lá hẹ, hò dô ta'], trace: 'h',
  },
  {
    n: 20, sec: 'sec-1', p: 'tr. 25', kind: 'letter',
    title: 'Bài 20: k · kh', subtitle: 'bó kê · quả khế · kẻ vở · con khỉ',
    focus: ['k', 'kh'], ladders: [['k', 'bó kê', 'kê', 'consonant'], ['kh', 'quả khế', 'khế', 'digraph', 'khe']],
    words: ['kê', 'khế', 'kẻ', 'khỉ'], lines: ['kẻ vở, con khỉ, cá kho khế · kha khá, khe khẽ'], trace: 'k',
  },
  {
    n: 21, sec: 'sec-1', p: 'tr. 26', kind: 'letter',
    title: 'Bài 21: r', subtitle: 'cá rô · rổ cá · rổ khế · ra-đi-ô',
    focus: ['r'], ladders: [['r', 'cá rô', 'rô', 'consonant', 'ca']],
    words: ['rô', 'rổ', 'rùa', 'rủ'], lines: ['rổ cá, rổ khế · ve ra rả, rủ rê'], trace: 'r',
  },
  {
    n: 22, sec: 'sec-1', p: 'tr. 27', kind: 'review',
    title: 'Bài 22: Ôn tập v, r, h, k, kh', subtitle: 'Quy tắc vàng: k chỉ đi với e, ê, i',
    focus: ['v', 'r', 'h', 'k', 'kh'], ladders: [['k', 'kẻ vở', 'kẻ', 'consonant']],
    words: ['kẻ', 'khế', 'rô', 'về', 'hổ'], lines: ['vo ve, rù rì, khe khẽ'], trace: 'k', matrixId: 'matrix-tap1-bai22',
  },

  // ================= PHẦN 2: BÀI 23–41 (Phụ âm ghép & Chữ in hoa) =================
  {
    n: 23, sec: 'sec-2', p: 'tr. 28', kind: 'letter',
    title: 'Bài 23: x', subtitle: 'xe mô tô · xẻ gỗ · lò xo · xe bò',
    focus: ['x'], ladders: [['x', 'xe mô tô', 'xe', 'consonant']],
    words: ['xe', 'xẻ', 'xa', 'xo'], lines: ['má đi xa về · xù xì, lò xo, xe bò'], trace: 'x',
  },
  {
    n: 24, sec: 'sec-2', p: 'tr. 29', kind: 'letter',
    title: 'Bài 24: s', subtitle: 'chim sẻ · su su · ca sĩ · lá sả',
    focus: ['s'], ladders: [['s', 'chim sẻ', 'sẻ', 'consonant']],
    words: ['sẻ', 'su', 'sĩ', 'sả'], lines: ['mẹ bé là ca sĩ · se sẽ, lá sả, đồ sứ'], trace: 's',
  },
  {
    n: 25, sec: 'sec-2', p: 'tr. 30', kind: 'letter',
    title: 'Bài 25: g · gh', subtitle: 'nhà ga · ghế gỗ · gà gô · gồ ghề',
    focus: ['g', 'gh'], ladders: [['g', 'nhà ga', 'ga', 'consonant'], ['gh', 'ghế gỗ', 'ghế', 'digraph', 'ghe']],
    words: ['ga', 'ghế', 'gà', 'ghi'], lines: ['bà kể để dì ghi · gồ ghề, gà gô'], trace: 'g',
  },
  {
    n: 26, sec: 'sec-2', p: 'tr. 31', kind: 'letter',
    title: 'Bài 26: gi', subtitle: 'cái giỏ · dì giã giò · gió to',
    focus: ['gi'], ladders: [['gi', 'cái giỏ', 'giỏ', 'digraph']],
    words: ['giỏ', 'gì', 'giò', 'gió'], lines: ['dì giã gì đó? dì giã giò · bà già, gió to'], trace: 'g',
  },
  {
    n: 27, sec: 'sec-2', p: 'tr. 32', kind: 'review',
    title: 'Bài 27: Ôn tập x, s, g, gh, gi', subtitle: 'Nhớ quy tắc gh chỉ đi với e, ê, i',
    focus: ['x', 's', 'g', 'gh', 'gi'], ladders: [['gh', 'ghế gỗ', 'ghế', 'digraph', 'ghe']],
    words: ['xe', 'sẻ', 'gà', 'ghế', 'gì'], lines: ['dì ghi gì đó?'], trace: 'g',
  },
  {
    n: 28, sec: 'sec-2', p: 'tr. 33', kind: 'letter',
    title: 'Bài 28: ng', subtitle: 'bắp ngô · ngủ · ngồ ngộ · cá ngừ',
    focus: ['ng'], ladders: [['ng', 'bắp ngô', 'ngô', 'digraph']],
    words: ['ngô', 'ngủ', 'ngã', 'ngừ'], lines: ['mẹ bế bé ngủ · ngồ ngộ, bé ngã, cá ngừ'], trace: 'n',
  },
  {
    n: 29, sec: 'sec-2', p: 'tr. 34', kind: 'letter',
    title: 'Bài 29: ngh', subtitle: 'con nghé · nghỉ hè · nghe · củ nghệ',
    focus: ['ngh'], ladders: [['ngh', 'con nghé', 'nghé', 'digraph']],
    words: ['nghé', 'nghe', 'nghỉ', 'nghệ'], lines: ['bé kể bà nghe · nghỉ hè bố và bé đi ra bờ bể'], trace: 'n',
  },
  {
    n: 30, sec: 'sec-2', p: 'tr. 35', kind: 'letter',
    title: 'Bài 30: nh', subtitle: 'nhà nghỉ · nhè nhẹ · nhỏ bé · nhớ nhà',
    focus: ['nh'], ladders: [['nh', 'nhà nghỉ', 'nhà', 'digraph', 'nha']],
    words: ['nhà', 'nhẹ', 'nhỏ', 'nhớ'], lines: ['khi đi nhớ đi nhè nhẹ · nhỏ bé, nhớ nhà'], trace: 'n',
  },
  {
    n: 31, sec: 'sec-2', p: 'tr. 36', kind: 'letter',
    title: 'Bài 31: th', subtitle: 'con thỏ · bì thư · thơ ca · thủ thỉ',
    focus: ['th'], ladders: [['th', 'con thỏ', 'thỏ', 'digraph', 'tho']],
    words: ['thỏ', 'thư', 'thơ', 'thu'], lines: ['lá thư · thì giờ · thơ ca · thủ thỉ, cá thu'], trace: 't',
  },
  {
    n: 32, sec: 'sec-2', p: 'tr. 37', kind: 'review',
    title: 'Bài 32: Ôn tập ng, ngh, nh, th', subtitle: 'Quy tắc ngh chỉ đi cùng e, ê, i',
    focus: ['ng', 'ngh', 'nh', 'th'], ladders: [['nh', 'ngôi nhà', 'nhà', 'digraph', 'nha']],
    words: ['ngô', 'nghe', 'nhà', 'thỏ'], lines: ['nghỉ hè, nhà thờ · bé thủ thỉ kể bà nghe'], trace: 'h',
  },
  {
    n: 33, sec: 'sec-2', p: 'tr. 38', kind: 'letter',
    title: 'Bài 33: ch', subtitle: 'chó xù · đi chợ · chỗ ở · chú',
    focus: ['ch'], ladders: [['ch', 'chó xù', 'chó', 'digraph']],
    words: ['chó', 'chợ', 'chờ', 'chú'], lines: ['bé ở nhà chờ mẹ đi chợ về'], trace: 'c',
  },
  {
    n: 34, sec: 'sec-2', p: 'tr. 39', kind: 'letter',
    title: 'Bài 34: tr', subtitle: 'bụi tre · nhà trẻ · lá tre · che chở',
    focus: ['tr'], ladders: [['tr', 'bụi tre', 'tre', 'digraph', 'tre']],
    words: ['tre', 'trẻ', 'trễ', 'trở'], lines: ['bé đi nhà trẻ, chớ đi trễ giờ'], trace: 't',
  },
  {
    n: 35, sec: 'sec-2', p: 'tr. 40', kind: 'letter',
    title: 'Bài 35: q · qu', subtitle: 'quả thị · quê nhà · quà quê',
    focus: ['q', 'qu'], ladders: [['qu', 'quả thị', 'quả', 'digraph']],
    words: ['quả', 'quà', 'quê', 'qua'], lines: ['bà và dì cho bé về quê · quê nhà có đủ thứ quả'], trace: 'q',
  },
  {
    n: 36, sec: 'sec-2', p: 'tr. 41', kind: 'letter',
    title: 'Bài 36: p · ph', subtitle: 'pí pa pí pô · phố xá · cà phê · phở',
    focus: ['p', 'ph'], ladders: [['p', 'pí pa pí pô', 'pô', 'consonant'], ['ph', 'phố xá', 'phố', 'digraph']],
    words: ['phố', 'phở', 'phê', 'pô'], lines: ['bà cho bé đi ra phố · phố xá có đủ thứ xe cộ'], trace: 'p',
  },
  {
    n: 37, sec: 'sec-2', p: 'tr. 42', kind: 'review',
    title: 'Bài 37: Ôn tập ch, tr, qu, p, ph', subtitle: 'chỉ trỏ · quê cha · cà phê',
    focus: ['ch', 'tr', 'qu', 'p', 'ph'], ladders: [['qu', 'quà quê', 'quà', 'digraph']],
    words: ['chó', 'tre', 'quà', 'phở'], lines: ['chỉ trỏ, quê cha'], trace: 'q',
  },
  {
    n: 38, sec: 'sec-2', p: 'tr. 43', kind: 'review',
    title: 'Bài 38: Ôn tập cặp nguyên âm láy', subtitle: 'ra rả · lò dò · lơ mơ · vỗ về · rủ rỉ',
    focus: ['a', 'o', 'ô', 'ơ', 'e', 'ê', 'i', 'u', 'ư'], ladders: [['o', 'đo đỏ', 'đỏ', 'vowel', 'hoa']],
    words: ['đỏ', 'cờ', 'dê', 'bò'], lines: ['ra rả, lò dò, đo đỏ, se sẽ, lí nhí, vỗ về'], trace: 'o',
  },
  {
    n: 39, sec: 'sec-2', p: 'tr. 44', kind: 'review',
    title: 'Bài 39: Ôn tập phụ âm đơn & đổi thanh', subtitle: 'ba · bà · bá · bả · bã · bạ',
    focus: ['b', 'c', 'k', 'd', 'đ'], ladders: [['b', 'ba bà bá', 'bà', 'consonant']],
    words: ['ba', 'bà', 'cá', 'kẻ', 'đỏ'], lines: ['Tập thay đổi 6 thanh điệu trên cùng một tiếng'], trace: 'b',
  },
  {
    n: 40, sec: 'sec-2', p: 'tr. 45', kind: 'review',
    title: 'Bài 40: Ôn tập 11 phụ âm ghép & Luật chính tả', subtitle: 'k, gh, ngh chỉ ghép với e, ê, i',
    focus: ['ch', 'th', 'nh', 'gh', 'ngh'], ladders: [['gh', 'ghế gỗ', 'ghế', 'digraph', 'ghe']],
    words: ['ghế', 'nghe', 'nhà', 'thỏ'], lines: ['Luật chính tả: k, gh, ngh chỉ ghép với e, ê, i'], trace: 'h',
  },
  {
    n: 41, sec: 'sec-2', p: 'tr. 46', kind: 'uppercase',
    title: 'Bài 41: Giới thiệu Chữ in hoa (A – Y)', subtitle: 'Đối chiếu 29 chữ in thường & chữ in hoa',
    focus: ['a', 'b', 'c', 'd', 'đ'], ladders: [['a', 'Chữ A hoa', 'ba', 'vowel'], ['b', 'Chữ B hoa', 'bà', 'consonant']],
    words: ['ba', 'bà', 'cá', 'dê', 'đỏ'], lines: ['A Ă Â B C D Đ E Ê G H I K L M N O Ô Ơ P Q R S T U Ư V X Y'], trace: 'a',
  },

  // ================= PHẦN 3: BÀI 42–64 (Phần Vần Tập 1: -n, -m, -i/-y, -o/-u) =================
  {
    n: 42, sec: 'sec-3', p: 'tr. 47', kind: 'rime',
    title: 'Bài 42: an', subtitle: 'nhà sàn · lan can · đàn ngan · bàn ghế',
    focus: ['an'], ladders: [['an', 'nhà sàn', 'sàn', 'rime', 'nha']],
    words: ['sàn', 'bàn', 'lan', 'ngan'], trace: 'a',
  },
  {
    n: 43, sec: 'sec-3', p: 'tr. 48', kind: 'rime',
    title: 'Bài 43: ă – ăn', subtitle: 'củ sắn · khăn rằn · thằn lằn · chăn dạ',
    focus: ['ăn'], ladders: [['ăn', 'củ sắn', 'sắn', 'rime']],
    words: ['sắn', 'khăn', 'chăn', 'ăn'], trace: 'ă',
  },
  {
    n: 44, sec: 'sec-3', p: 'tr. 49', kind: 'rime',
    title: 'Bài 44: â – ân', subtitle: 'cân bàn · cần cù · quả mận · cẩn thận',
    focus: ['ân'], ladders: [['ân', 'cân bàn', 'cân', 'rime']],
    words: ['cân', 'cần', 'mận', 'chân'], trace: 'â',
  },
  {
    n: 45, sec: 'sec-3', p: 'tr. 50–51', kind: 'rime',
    title: 'Bài 45: on · ôn · ơn', subtitle: 'quả bồ hòn · con chồn · cá thờn bơn',
    focus: ['on', 'ôn', 'ơn'], ladders: [['on', 'quả bồ hòn', 'hòn', 'rime'], ['ôn', 'con chồn', 'chồn', 'rime']],
    words: ['hòn', 'chồn', 'bơn', 'lợn', 'sơn'], lines: ['Mẹ bế bé đi nhà trẻ. Cô ân cần đón bé. Cô hôn bé.'], trace: 'o',
  },
  {
    n: 46, sec: 'sec-3', p: 'tr. 52–53', kind: 'rime',
    title: 'Bài 46: en · ên', subtitle: 'dế mèn · con nhện · mũ len · đèn pha · con sên',
    focus: ['en', 'ên'], ladders: [['en', 'dế mèn', 'mèn', 'rime'], ['ên', 'con nhện', 'nhện', 'rime']],
    words: ['mèn', 'nhện', 'đèn', 'sên'], lines: ['Nhà chú dế mèn ở bên bờ tre.'], trace: 'e',
  },
  {
    n: 47, sec: 'sec-3', p: 'tr. 54–55', kind: 'rime',
    title: 'Bài 47: in · un', subtitle: 'số chín · con giun · chữ in · bún bò',
    focus: ['in', 'un'], ladders: [['in', 'số chín', 'chín', 'rime'], ['un', 'con giun', 'giun', 'rime']],
    words: ['chín', 'giun', 'in', 'bún'], lines: ['Ủn à ủn ỉn!', 'Chín chú lợn con', 'Ăn đã no tròn', 'Cả đàn đi ngủ.'], trace: 'i',
  },
  {
    n: 48, sec: 'sec-3', p: 'tr. 56–57', kind: 'review',
    title: 'Bài 48: Ôn tập các vần có n ở cuối', subtitle: 'an, ăn, ân, on, ôn, ơn, en, ên, in, un',
    focus: ['an', 'ăn', 'ân', 'on', 'en', 'in'], ladders: [['an', 'nhà sàn', 'sàn', 'rime', 'nha']],
    words: ['sàn', 'sắn', 'cân', 'đèn', 'chín'], lines: ['Lan cho ngan ăn giun, bà khen Lan.'], trace: 'n', matrixId: 'matrix-tap1-bai79',
  },
  {
    n: 49, sec: 'sec-3', p: 'tr. 58–59', kind: 'rime',
    title: 'Bài 49: am', subtitle: 'quả cam · quả trám · thảm cỏ · xe lam',
    focus: ['am'], ladders: [['am', 'quả cam', 'cam', 'rime', 'cam']],
    words: ['cam', 'trám', 'thảm', 'lam'], lines: ['Bé lon ton ra ngõ đón bà. Bà cho bé quả cam.'], trace: 'a',
  },
  {
    n: 50, sec: 'sec-3', p: 'tr. 60–61', kind: 'rime',
    title: 'Bài 50: ăm · âm', subtitle: 'con tằm · quả gấc/tấm · đỏ thắm · mầm non',
    focus: ['ăm', 'âm'], ladders: [['ăm', 'con tằm', 'tằm', 'rime'], ['âm', 'mầm non', 'mầm', 'rime']],
    words: ['tằm', 'thắm', 'chăm', 'mầm', 'tấm'], lines: ['Bé cho đàn gà con ăn tấm. Bố khen bé chăm làm.'], trace: 'ă',
  },
  {
    n: 51, sec: 'sec-3', p: 'tr. 62–63', kind: 'rime',
    title: 'Bài 51: om · ôm · ơm', subtitle: 'com pa · chôm chôm · ổ rơm · đom đóm · con tôm',
    focus: ['om', 'ôm', 'ơm'], ladders: [['om', 'đom đóm', 'đóm', 'rime'], ['ôm', 'quả chôm chôm', 'chôm', 'rime']],
    words: ['đóm', 'tôm', 'cơm', 'rơm'], lines: ['Thôn xóm đã lên đèn. Cơm chín thơm làn gió.'], trace: 'o',
  },
  {
    n: 52, sec: 'sec-3', p: 'tr. 64–65', kind: 'rime',
    title: 'Bài 52: em · êm', subtitle: 'que kem · ghế đệm · tem thư · thềm nhà',
    focus: ['em', 'êm'], ladders: [['em', 'que kem', 'kem', 'rime'], ['êm', 'ghế đệm', 'đệm', 'rime']],
    words: ['kem', 'đệm', 'tem', 'đêm'], lines: ['Đêm đêm bên ngọn đèn, chị và em đan len.'], trace: 'e',
  },
  {
    n: 53, sec: 'sec-3', p: 'tr. 66–67', kind: 'rime',
    title: 'Bài 53: im · um', subtitle: 'tổ chim · tôm hùm · con nhím · chùm nhãn',
    focus: ['im', 'um'], ladders: [['im', 'tổ chim', 'chim', 'rime', 'tre'], ['um', 'tôm hùm', 'hùm', 'rime']],
    words: ['chim', 'hùm', 'nhím', 'chùm'], lines: ['Hè về trên quê em,', 'Quả sim chín tim tím,', 'Lá chen lá um tùm.'], trace: 'i', readingId: 'he-ve',
  },
  {
    n: 54, sec: 'sec-3', p: 'tr. 68–69', kind: 'review',
    title: 'Bài 54: Ôn tập các vần có m ở cuối', subtitle: 'am, ăm, âm, om, ôm, ơm, em, êm, im, um',
    focus: ['am', 'ăm', 'âm', 'om', 'em', 'im', 'um'], ladders: [['am', 'quả cam', 'cam', 'rime', 'cam']],
    words: ['cam', 'chim', 'chùm', 'kem', 'tôm'], lines: ['Bé chăm làm. Hôm qua, bố cho bé đi xem phim.'], trace: 'm', matrixId: 'matrix-tap1-bai79',
  },
  {
    n: 55, sec: 'sec-3', p: 'tr. 70–71', kind: 'rime',
    title: 'Bài 55: ai', subtitle: 'chùm vải · xóm chài · cô lái đò · nai mẹ',
    focus: ['ai'], ladders: [['ai', 'chùm vải', 'vải', 'rime']],
    words: ['vải', 'chài', 'lái', 'nai'], lines: ['Nai mẹ và nai con. Cả đàn đi ăn sớm.'], trace: 'a',
  },
  {
    n: 56, sec: 'sec-3', p: 'tr. 72–73', kind: 'rime',
    title: 'Bài 56: ay · ây', subtitle: 'máy bay · ghế mây · bàn tay · nhảy dây',
    focus: ['ay', 'ây'], ladders: [['ay', 'máy bay', 'bay', 'rime'], ['ây', 'ghế mây', 'mây', 'rime']],
    words: ['bay', 'mây', 'tay', 'giấy'], lines: ['Đu quay, đu quay', 'Em đi máy bay!', 'Bè bạn sum vầy,', 'Hay hay hay hay!'], trace: 'y',
  },
  {
    n: 57, sec: 'sec-3', p: 'tr. 74–75', kind: 'rime',
    title: 'Bài 57: oi · ôi · ơi', subtitle: 'con voi · cái nôi · con dơi · bộ đội · đi chơi',
    focus: ['oi', 'ôi', 'ơi'], ladders: [['oi', 'con voi', 'voi', 'rime'], ['ơi', 'bầu trời', 'trời', 'rime', 'mat-troi']],
    words: ['voi', 'nôi', 'dơi', 'trời'], lines: ['Chim non mới nở, chim mẹ mớm mồi.'], trace: 'o',
  },
  {
    n: 58, sec: 'sec-3', p: 'tr. 76–77', kind: 'rime',
    title: 'Bài 58: ui · ưi', subtitle: 'cái túi · gửi thư · đồi núi · vui chơi',
    focus: ['ui', 'ưi'], ladders: [['ui', 'cái túi', 'túi', 'rime'], ['ưi', 'gửi thư', 'gửi', 'rime']],
    words: ['túi', 'gửi', 'núi', 'vui'], lines: ['Con gà mái mẹ', 'Cặm cụi tìm mồi', 'Để đàn con nhỏ', 'Nhởn nhơ vui chơi.'], trace: 'u',
  },
  {
    n: 59, sec: 'sec-3', p: 'tr. 78–79', kind: 'review',
    title: 'Bài 59: Ôn tập các vần có i, y ở cuối', subtitle: 'ai, ay, ây, oi, ôi, ơi, ui, ưi',
    focus: ['ai', 'ay', 'ây', 'oi', 'ôi', 'ơi', 'ui', 'ưi'], ladders: [['ơi', 'ông mặt trời', 'trời', 'rime', 'mat-troi']],
    words: ['vải', 'bay', 'voi', 'trời', 'núi'], lines: ['Thôn em đổi mới', 'Đã có máy cày', 'Rồi ngày mai đây', 'Em ngồi cầm lái.'], trace: 'i', matrixId: 'matrix-tap1-bai79',
  },
  {
    n: 60, sec: 'sec-3', p: 'tr. 80–81', kind: 'rime',
    title: 'Bài 60: ao · eo', subtitle: 'con dao · cái kéo · chào cờ · con mèo',
    focus: ['ao', 'eo'], ladders: [['ao', 'ngôi sao', 'sao', 'rime', 'mat-troi'], ['eo', 'con mèo', 'mèo', 'rime', 'meo']],
    words: ['dao', 'kéo', 'sao', 'mèo'], lines: ['Bầy chim chào mào', 'Xây tổ trên cao', 'Gió về nhẹ thổi', 'Lao xao, lao xao!'], trace: 'a',
  },
  {
    n: 61, sec: 'sec-3', p: 'tr. 82–83', kind: 'rime',
    title: 'Bài 61: au · âu', subtitle: 'quả cau · bồ câu · rau cải · con gấu · đàn bầu',
    focus: ['au', 'âu'], ladders: [['au', 'quả cau', 'cau', 'rime'], ['âu', 'bồ câu', 'câu', 'rime']],
    words: ['cau', 'câu', 'rau', 'trâu'], lines: ['Trâu ơi ta bảo trâu này:', 'Trâu ăn no cỏ trâu cày với ta.'], trace: 'u',
  },
  {
    n: 62, sec: 'sec-3', p: 'tr. 84–85', kind: 'rime',
    title: 'Bài 62: êu', subtitle: 'cái lều · gối thêu · khêu đèn · mèo kêu meo meo',
    focus: ['êu'], ladders: [['êu', 'cái lều', 'lều', 'rime']],
    words: ['lều', 'thêu', 'kêu', 'sếu'], lines: ['Đàn sếu bay, đàn sếu bay,', 'Bay đi đâu cả tối ngày sếu ơi?'], trace: 'ê',
  },
  {
    n: 63, sec: 'sec-3', p: 'tr. 86–87', kind: 'rime',
    title: 'Bài 63: iu · ưu', subtitle: 'cái rìu · con cừu · bé xíu · cây lựu',
    focus: ['iu', 'ưu'], ladders: [['iu', 'cái rìu', 'rìu', 'rime'], ['ưu', 'con cừu', 'cừu', 'rime', 'bo']],
    words: ['rìu', 'cừu', 'xíu', 'lựu'], lines: ['Đầu nhà cây lựu sai trĩu quả.'], trace: 'ư',
  },
  {
    n: 64, sec: 'sec-3', p: 'tr. 88–89', kind: 'review',
    title: 'Bài 64: Ôn tập các vần có o, u ở cuối', subtitle: 'ao, eo, au, âu, êu, iu, ưu',
    focus: ['ao', 'eo', 'au', 'âu', 'êu', 'iu', 'ưu'], ladders: [['ao', 'ngôi sao', 'sao', 'rime', 'mat-troi']],
    words: ['sao', 'mèo', 'rìu', 'cừu'], lines: ['Đêm hè trời đầy sao', 'Bé nằm ngủ thiu thiu', 'Lá cây reo rì rào', 'Như ru cho bé ngủ.'], trace: 'u', matrixId: 'matrix-tap1-bai79',
  },

  // ================= PHẦN 4: BÀI 65–80 (Vần khép -c, -t, -p & Tổng ôn cuối HK I) =================
  {
    n: 65, sec: 'sec-4', p: 'tr. 90–91', kind: 'rime',
    title: 'Bài 65: ac · ăc · âc', subtitle: 'củ lạc · con tắc kè · quả gấc · bản nhạc',
    focus: ['ac', 'ăc', 'âc'], ladders: [['ac', 'củ lạc', 'lạc', 'rime'], ['ăc', 'con tắc kè', 'tắc', 'rime']],
    words: ['lạc', 'tắc', 'gấc', 'nhạc'], lines: ['Mặc gió núi đèo cao, quân đi như thác chảy.'], trace: 'c',
  },
  {
    n: 66, sec: 'sec-4', p: 'tr. 92–93', kind: 'rime',
    title: 'Bài 66: oc · ôc', subtitle: 'con sóc · vỏ ốc · con cóc · gốc cây',
    focus: ['oc', 'ôc'], ladders: [['oc', 'con sóc', 'sóc', 'rime'], ['ôc', 'vỏ ốc', 'ốc', 'rime']],
    words: ['sóc', 'ốc', 'cóc', 'gốc'], lines: ['Cốc, cốc, cốc!', '- Ai gọi đó?', '- Tôi là thỏ.', '- Nếu là thỏ, cho xem tai.'], trace: 'o',
  },
  {
    n: 67, sec: 'sec-4', p: 'tr. 94–95', kind: 'rime',
    title: 'Bài 67: uc · ưc', subtitle: 'máy xúc · lọ mực · thức ăn · thơm phức',
    focus: ['uc', 'ưc'], ladders: [['uc', 'máy xúc', 'xúc', 'rime'], ['ưc', 'lọ mực', 'mực', 'rime']],
    words: ['xúc', 'mực', 'cúc', 'phức'], lines: ['Thu về cúc nở, sực nức mùi thơm.'], trace: 'u',
  },
  {
    n: 68, sec: 'sec-4', p: 'tr. 96–97', kind: 'review',
    title: 'Bài 68: Ôn tập các vần có c ở cuối', subtitle: 'ac, ăc, âc, oc, ôc, uc, ưc',
    focus: ['ac', 'ăc', 'âc', 'oc', 'ôc', 'uc', 'ưc'], ladders: [['oc', 'con sóc', 'sóc', 'rime']],
    words: ['lạc', 'sóc', 'ốc', 'mực'], lines: ['Nhớ lời Bác dạy: Chăm học, chăm làm', 'Bố mẹ đều khen, thầy cô vui vẻ.'], trace: 'c', matrixId: 'matrix-tap1-bai79',
  },
  {
    n: 69, sec: 'sec-4', p: 'tr. 98–99', kind: 'rime',
    title: 'Bài 69: at · ăt · ât', subtitle: 'bãi cát · chim cắt · đôi tất · bài hát · thật thà',
    focus: ['at', 'ăt', 'ât'], ladders: [['at', 'bài hát', 'hát', 'rime'], ['ăt', 'đôi mắt', 'mắt', 'rime']],
    words: ['cát', 'cắt', 'tất', 'hát'], lines: ['Mặt trời lên ấm đất quê ta', 'Thôn xóm vui cấy cày gặt hái.'], trace: 't',
  },
  {
    n: 70, sec: 'sec-4', p: 'tr. 100–101', kind: 'rime',
    title: 'Bài 70: ot · ôt · ơt', subtitle: 'cái sọt · củ cà rốt · cái vợt · chim hót · quả ớt',
    focus: ['ot', 'ôt', 'ơt'], ladders: [['ôt', 'củ cà rốt', 'rốt', 'rime'], ['ơt', 'cái vợt', 'vợt', 'rime']],
    words: ['sọt', 'rốt', 'vợt', 'ớt'], lines: ['Cột cờ cao chót vót, phần phật lá cờ bay.'], trace: 'ơ',
  },
  {
    n: 71, sec: 'sec-4', p: 'tr. 102–103', kind: 'rime',
    title: 'Bài 71: et · êt · it', subtitle: 'con vẹt · bồ kết · con vịt · quả mít',
    focus: ['et', 'êt', 'it'], ladders: [['et', 'con vẹt', 'vẹt', 'rime'], ['it', 'con vịt', 'vịt', 'rime', 'vit']],
    words: ['vẹt', 'kết', 'vịt', 'mít'], lines: ['Trời ren rét', 'Tết đến rồi', 'Đào, mai nở', 'Thật là vui!'], trace: 't',
  },
  {
    n: 72, sec: 'sec-4', p: 'tr. 104–105', kind: 'rime',
    title: 'Bài 72: ut · ưt', subtitle: 'bút bi · mứt tết · chăm chút · gió hun hút',
    focus: ['ut', 'ưt'], ladders: [['ut', 'bút bi', 'bút', 'rime'], ['ưt', 'mứt tết', 'mứt', 'rime']],
    words: ['bút', 'mứt', 'chút', 'vụt'], lines: ['Mẹ cho cây bút', 'Em vẽ con tàu', 'Lao đi vùn vụt.'], trace: 'u',
  },
  {
    n: 73, sec: 'sec-4', p: 'tr. 106–107', kind: 'review',
    title: 'Bài 73: Ôn tập các vần có t ở cuối', subtitle: 'at, ăt, ât, ot, ôt, ơt, et, êt, it, ut, ưt',
    focus: ['at', 'ăt', 'ât', 'ot', 'ôt', 'it', 'ut'], ladders: [['it', 'con vịt', 'vịt', 'rime', 'vit']],
    words: ['hát', 'mắt', 'vịt', 'bút', 'mứt'], lines: ['Mỗi tấc đất thấm bao giọt mồ hôi', 'Cho quả ngọt trái sai, cho em vui ca hát.'], trace: 't', matrixId: 'matrix-tap1-bai79',
  },
  {
    n: 74, sec: 'sec-4', p: 'tr. 108–109', kind: 'rime',
    title: 'Bài 74: ap · ăp · âp', subtitle: 'xe đạp · cải bắp · cá mập · cắp cặp · tấp nập',
    focus: ['ap', 'ăp', 'âp'], ladders: [['ap', 'xe đạp', 'đạp', 'rime'], ['ăp', 'cặp sách', 'cặp', 'rime']],
    words: ['đạp', 'bắp', 'cặp', 'mập'], lines: ['Rầm rập, rầm rầm rập', 'Nào bạn nhấc chân cao, hãy vào vui nhảy sạp.'], trace: 'p',
  },
  {
    n: 75, sec: 'sec-4', p: 'tr. 110–111', kind: 'rime',
    title: 'Bài 75: op · ôp · ơp', subtitle: 'con cọp · tốp ca · tia chớp · họp lớp · hộp bút',
    focus: ['op', 'ôp', 'ơp'], ladders: [['op', 'con cọp', 'cọp', 'rime'], ['ôp', 'hộp bút', 'hộp', 'rime']],
    words: ['cọp', 'tốp', 'chớp', 'lớp'], lines: ['Bé ơi! Bé dậy đến lớp Mầm non', 'Con trâu tai vẫy, con gà mào son!'], trace: 'p',
  },
  {
    n: 76, sec: 'sec-4', p: 'tr. 112–113', kind: 'rime',
    title: 'Bài 76: ep · êp', subtitle: 'cá chép · đèn xếp · đôi dép · gạo nếp',
    focus: ['ep', 'êp'], ladders: [['ep', 'cá chép', 'chép', 'rime', 'ca'], ['êp', 'đèn xếp', 'xếp', 'rime', 'den-long']],
    words: ['chép', 'xếp', 'dép', 'nếp'], lines: ['Đôi dép đơn sơ, đôi dép Bác Hồ,', 'Đã đi khắp nẻo quê nhà, Bác ơi!'], trace: 'e',
  },
  {
    n: 77, sec: 'sec-4', p: 'tr. 114–115', kind: 'rime',
    title: 'Bài 77: ip · up', subtitle: 'nhịp cầu · búp sen · chim bìm bịp · chụp đèn',
    focus: ['ip', 'up'], ladders: [['ip', 'nhịp cầu', 'nhịp', 'rime'], ['up', 'búp sen', 'búp', 'rime', 'hoa']],
    words: ['nhịp', 'búp', 'bịp', 'chụp'], lines: ['Búp sen nhỏ bên bờ ao', 'Như tay bé vẫy trời cao.'], trace: 'p',
  },
  {
    n: 78, sec: 'sec-4', p: 'tr. 116–117', kind: 'review',
    title: 'Bài 78: Ôn tập các vần có p ở cuối', subtitle: 'ap, ăp, âp, op, ôp, ơp, ep, êp, ip, up',
    focus: ['ap', 'ăp', 'âp', 'op', 'ôp', 'ep', 'ip', 'up'], ladders: [['ăp', 'cặp sách', 'cặp', 'rime']],
    words: ['đạp', 'cặp', 'cọp', 'dép', 'búp'], lines: ['Xe cộ tấp nập qua cầu. Xe tải bấm còi: "Píp píp!".'], trace: 'p', matrixId: 'matrix-tap1-bai79',
  },
  {
    n: 79, sec: 'sec-4', p: 'tr. 118', kind: 'review',
    title: 'Bài 79: Ôn tập cuối học kì I (Bảng 11×7 vần)', subtitle: 'Toàn bộ 11 nguyên âm × 7 âm cuối Tập 1',
    focus: ['an', 'am', 'ac', 'at', 'ap', 'ai', 'ao'], ladders: [['am', 'quả cam', 'cam', 'rime', 'cam']],
    words: ['sàn', 'cam', 'lạc', 'bát', 'đạp'], trace: 'a', matrixId: 'matrix-tap1-bai79',
  },
  {
    n: 80, sec: 'sec-4', p: 'tr. 119', kind: 'review',
    title: 'Bài 80: Ôn tập cuối học kì I & Đố em', subtitle: 'Tìm tiếng có vần đã học & Câu đố Chú heo',
    focus: ['it', 'ip', 'o'], ladders: [['it', 'con vịt', 'vịt', 'rime', 'vit']],
    words: ['sàn', 'cam', 'voi', 'trâu', 'cặp'], lines: ['Con gì ăn no, má to mắt híp,', 'Mồm kêu ụt ịt, nằm thở phì phò?'], trace: 'o', matrixId: 'matrix-tap1-bai79', readingId: 'do-em-chu-heo',
  },
];

export const SGK_TAP1_LESSONS: readonly SgkFullLesson[] = hydrateTap1(TAP1_SEEDS);
