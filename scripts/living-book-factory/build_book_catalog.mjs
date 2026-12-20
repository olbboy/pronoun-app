#!/usr/bin/env node
/**
 * Vần Vui — Complete 46/46 Living Book Pages Catalog Generator
 * Reads ALL 46 reading & riddle passages from `@vanvui/phonics-engine` source files,
 * pairs them with the 5 hand-tuned hero configs + 41 Track A CoreML decomposed manifests
 * (`apps/web/public/3d/book-pages/<id>-manifest.json`), extracts verbatim Vietnamese
 * words from each passage's lines for bidirectional Word <-> World sync, and writes
 * the complete type-safe `apps/web/src/data/livingBookPages.ts` using `resolveMediaUrl`.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const BOOK_DIR = join(ROOT, 'apps/web/public/3d/book-pages');
const OUT_TS = join(ROOT, 'apps/web/src/data/livingBookPages.ts');

const STOP_WORDS = new Set([
  'và', 'là', 'của', 'có', 'một', 'những', 'các', 'cho', 'với', 'để', 'như', 'khi',
  'rồi', 'thì', 'mà', 'ở', 'từ', 'vào', 'ra', 'lên', 'xuống', 'đi', 'lại', 'được',
  'không', 'rất', 'cũng', 'vẫn', 'đã', 'sẽ', 'đang', 'này', 'ấy', 'đó', 'kia', 'nào',
  'ai', 'gì', 'sao', 'đâu', 'thế', 'nên', 'vì', 'bởi', 'hay', 'hoặc', 'nhưng', 'nếu',
  'tôi', 'em', 'con', 'cháu', 'anh', 'chị', 'bạn', 'nó', 'họ', 'ta', 'mình', 'cả', 'mọi',
  'hơn', 'nhất', 'lắm', 'quá', 'ôi', 'ơi', 'ạ', 'nhé', 'nhỉ', 'đấy', 'đây', 'chỉ', 'còn',
  'bên', 'trên', 'dưới', 'trong', 'ngoài', 'giữa', 'qua', 'về', 'tới', 'đến', 'theo', 'cùng',
]);

function parsePassages(filePath) {
  const src = readFileSync(filePath, 'utf8');
  const blocks = src.split(/\n  \{\n    id: '/).slice(1);
  const out = [];
  for (const b of blocks) {
    const id = b.slice(0, b.indexOf("'"));
    if (id.startsWith('matrix-')) continue;
    const title = (b.match(/title:\s*'([^']+)'/) || [])[1];
    const kind = (b.match(/kind:\s*'(poem|story|dong_dao|riddle)'/) || [])[1];
    if (!title || !kind) continue;
    const rimesMatch = b.match(/targetRimes:\s*\[([^\]]+)\]/);
    const targetRimes = rimesMatch
      ? [...rimesMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
      : [];
    const linesMatch = b.match(/lines:\s*\[([\s\S]*?)\n    \],/);
    const lines = linesMatch
      ? [...linesMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
      : [];
    out.push({ id, title, kind, targetRimes, lines });
  }
  return out;
}

function shortCoverTitle(passage) {
  if (passage.kind === 'riddle') {
    const num = (passage.title.match(/Câu đố\s*(\d+)/i) || [])[1];
    return num ? `CÂU ĐỐ ${num}` : 'CÂU ĐỐ VUI';
  }
  const words = passage.title.trim().split(/\s+/);
  return words.slice(0, 3).join(' ').toUpperCase();
}

function pickAtmosphere(p) {
  const txt = `${p.title} ${p.lines.join(' ')}`.toLowerCase();
  if (/trăng|đêm|khuya|mỏ|lò|nung/.test(txt)) return 'fireflies';
  if (/mưa|bão|giông/.test(txt)) return 'rain';
  if (/hoa|hồng|bưởi|đào|phượng|bướm|cây bàng|vườn|ong|mùa hè|hè về|chị võ thị sáu/.test(txt)) {
    return 'petals';
  }
  return 'sunbeams';
}

function needsRelight(p) {
  const txt = `${p.title} ${p.lines.join(' ')}`.toLowerCase();
  return /trăng|đêm|mỏ|nung|lò|đèn/.test(txt);
}

function extractPassageWords(passage, count = 5) {
  const rawTokens = passage.lines
    .join(' ')
    .normalize('NFC')
    .replace(/[.,!?:;"“”()…—–-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => w.length >= 2 && /^[a-zàáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]+$/i.test(w));

  const seen = new Set();
  const scored = [];
  for (const w of rawTokens) {
    if (seen.has(w)) continue;
    seen.add(w);
    const isStop = STOP_WORDS.has(w);
    const rimeHit = passage.targetRimes.some((r) => w.endsWith(r));
    const score = (rimeHit ? 30 : 0) + (isStop ? -25 : 15) + Math.min(8, w.length);
    scored.push({ w, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map((x) => x.w);
}

// Hand-tuned gold configurations for our first 5 showcase pages
const HAND_TUNED_OVERRIDES = {
  'td-01': {
    pageId: 'td-01',
    title: 'Trường em',
    sourceTrack: 'bespoke_3plane',
    coverWord: 'TRƯỜNG EM',
    coverPosClass: 'left-[62%] top-[16%] -translate-x-1/2',
    coverColorClass: 'text-[#2c1e16]/90',
    sceneSrc: '/3d/book-pages/td-01-scene.webp',
    midSrc: '/3d/book-pages/td-01-mid.webp',
    nearSrc: '/3d/book-pages/td-01-near.webp',
    midBaseOffset: [0, 3.2],
    atmosphere: 'sunbeams',
    hotspots: [
      { word: 'trường', label: 'Ngôi trường', hint: 'Ngôi trường ngói mới đỏ hồng mọc lên giữa đồng lúa.', plane: 'scene', xPct: 33, yPct: 45 },
      { word: 'ngói', label: 'Mái ngói đỏ', hint: 'Mái ngói mới đỏ hồng ấm áp trong nắng sớm.', plane: 'scene', xPct: 45, yPct: 34 },
      { word: 'lúa', label: 'Đồng lúa xanh', hint: 'Cánh đồng lúa xanh mướt rì rào theo gió sớm.', plane: 'mid', xPct: 24, yPct: 76 },
      { word: 'bước', label: 'Bước chân nhanh', hint: 'Hai bạn nhỏ vui bước chân nhanh tới trường.', plane: 'mid', xPct: 58, yPct: 68 },
      { word: 'gió', label: 'Gió sớm & bướm', hint: 'Gió về đồng lúa reo quanh cùng cánh bướm vàng.', plane: 'near', xPct: 82, yPct: 78 },
      { word: 'xanh', label: 'Lá tre xanh', hint: 'Nhành tre xanh tươi đung đưa trước nắng mai.', plane: 'near', xPct: 16, yPct: 24 },
    ],
    narrationCues: [
      { lineIndex: 0, targetX: -0.45, targetY: -0.1, focusWord: 'ngói' },
      { lineIndex: 1, targetX: -0.25, targetY: 0.15, focusWord: 'lúa' },
      { lineIndex: 2, targetX: 0.55, targetY: 0.1, focusWord: 'gió' },
      { lineIndex: 3, targetX: 0.25, targetY: 0.05, focusWord: 'bước' },
    ],
  },
  'td-02': {
    pageId: 'td-02',
    title: 'Quyển sách mới',
    sourceTrack: 'scan_decomposed',
    coverWord: 'SÁCH MỚI',
    coverPosClass: 'left-[58%] top-[14%] -translate-x-1/2',
    coverColorClass: 'text-[#2c1e16]/90',
    sceneSrc: '/3d/book-pages/td-02-scene.webp',
    midSrc: '/3d/book-pages/td-02-mid.webp',
    nearSrc: '/3d/book-pages/td-02-near.webp',
    depthSrc: '/3d/book-pages/td-02-depth.webp',
    atmosphere: 'sunbeams',
    hotspots: [
      { word: 'sách', label: 'Quyển sách mới', hint: 'Quyển sách mới tinh, mùi giấy thơm phức, nhiều tranh đẹp.', plane: 'mid', xPct: 53, yPct: 72 },
      { word: 'bà', label: 'Bà hiền hậu', hint: 'Quỳnh chạy về nhà khoe sách mới với bà và chị.', plane: 'mid', xPct: 40, yPct: 45 },
      { word: 'chị', label: 'Chị gái', hint: 'Chị gái mỉm cười cùng Quỳnh ngắm từng trang tranh.', plane: 'mid', xPct: 62, yPct: 50 },
      { word: 'nhà', label: 'Hiên nhà ấm', hint: 'Hiên nhà gỗ ngập tràn nắng sớm và hương vườn quê.', plane: 'scene', xPct: 24, yPct: 30 },
      { word: 'tranh', label: 'Tranh vẽ đẹp', hint: 'Những bức tranh màu nước rực rỡ mở ra thế giới mới.', plane: 'near', xPct: 82, yPct: 78 },
    ],
    narrationCues: [
      { lineIndex: 0, targetX: 0.0, targetY: 0.1, focusWord: 'sách' },
      { lineIndex: 1, targetX: -0.45, targetY: 0.0, focusWord: 'bà' },
      { lineIndex: 2, targetX: 0.45, targetY: 0.12, focusWord: 'tranh' },
    ],
  },
  'cai-bong': {
    pageId: 'cai-bong',
    title: 'Cái Bống',
    sourceTrack: 'bespoke_3plane',
    coverWord: 'CÁI BỐNG',
    coverPosClass: 'left-[55%] top-[14%] -translate-x-1/2',
    coverColorClass: 'text-[#2c1e16]/90',
    sceneSrc: '/3d/book-pages/cai-bong-scene.webp',
    midSrc: '/3d/book-pages/cai-bong-mid.webp',
    nearSrc: '/3d/book-pages/cai-bong-near.webp',
    atmosphere: 'rain',
    hotspots: [
      { word: 'bống', label: 'Bé Cái Bống', hint: 'Cái bống khéo sảy, khéo sàng giúp mẹ nấu cơm.', plane: 'mid', xPct: 45, yPct: 62 },
      { word: 'cơm', label: 'Bát cơm ấm', hint: 'Bống chăm chỉ sàng gạo cho mẹ nấu bữa cơm thơm.', plane: 'mid', xPct: 34, yPct: 80 },
      { word: 'mẹ', label: 'Mẹ đi chợ', hint: 'Mẹ bống đi chợ đường trơn, bống chạy ra gánh đỡ.', plane: 'mid', xPct: 62, yPct: 58 },
      { word: 'mưa', label: 'Cơn mưa ròng', hint: 'Cơn mưa chiều lất phất trên mái ngói làng quê.', plane: 'scene', xPct: 76, yPct: 42 },
      { word: 'đường', label: 'Đường trơn', hint: 'Con đường làng ẩm ướt uốn lượn bên hiên nhà.', plane: 'scene', xPct: 24, yPct: 52 },
      { word: 'sàng', label: 'Nong sàng tre', hint: 'Chiếc nong sàng tre vàng ấm treo dưới mái hiên.', plane: 'near', xPct: 82, yPct: 79 },
    ],
    narrationCues: [
      { lineIndex: 0, targetX: -0.1, targetY: 0.05, focusWord: 'bống' },
      { lineIndex: 1, targetX: -0.35, targetY: 0.15, focusWord: 'cơm' },
      { lineIndex: 2, targetX: 0.4, targetY: 0.0, focusWord: 'mẹ' },
      { lineIndex: 3, targetX: 0.55, targetY: -0.1, focusWord: 'mưa' },
    ],
  },
  'chim-sau': {
    pageId: 'chim-sau',
    title: 'Chim sâu',
    sourceTrack: 'bespoke_3plane',
    coverWord: 'CHIM SÂU',
    coverPosClass: 'left-[72%] top-[16%] -translate-x-1/2',
    coverColorClass: 'text-[#2c1e16]/90',
    sceneSrc: '/3d/book-pages/chim-sau-scene.webp',
    midSrc: '/3d/book-pages/chim-sau-mid.webp',
    nearSrc: '/3d/book-pages/chim-sau-near.webp',
    atmosphere: 'petals',
    hotspots: [
      { word: 'chim', label: 'Chú chim sâu', hint: 'Chim sâu nho nhỏ, chăm nhặt chăm tìm suốt ngày.', plane: 'mid', xPct: 46, yPct: 52 },
      { word: 'mỏ', label: 'Cái mỏ xinh', hint: 'Cái mỏ xinh xinh khéo léo bắt sâu cho vườn cây.', plane: 'mid', xPct: 56, yPct: 48 },
      { word: 'sâu', label: 'Chú sâu nhỏ', hint: 'Chim sâu tinh mắt bắt sâu bảo vệ từng tán lá.', plane: 'mid', xPct: 63, yPct: 60 },
      { word: 'cây', label: 'Vườn cây xuân', hint: 'Cây yêu chim quá, cây vẫy, cây vui rộn ràng.', plane: 'scene', xPct: 28, yPct: 36 },
      { word: 'lá', label: 'Lá xanh non', hint: 'Từng chiếc lá xanh mượt rung rinh dưới nắng mai.', plane: 'near', xPct: 16, yPct: 68 },
      { word: 'hoa', label: 'Hoa bưởi trắng', hint: 'Búp nở, hoa cười chào chú chim sâu chăm chỉ.', plane: 'near', xPct: 80, yPct: 78 },
    ],
    narrationCues: [
      { lineIndex: 0, targetX: -0.1, targetY: 0.0, focusWord: 'chim' },
      { lineIndex: 1, targetX: 0.25, targetY: 0.05, focusWord: 'sâu' },
      { lineIndex: 2, targetX: -0.5, targetY: -0.1, focusWord: 'cây' },
      { lineIndex: 3, targetX: 0.55, targetY: 0.15, focusWord: 'hoa' },
    ],
  },
  'trang-sang': {
    pageId: 'trang-sang',
    title: 'Trăng sáng sân nhà em',
    sourceTrack: 'bespoke_3plane',
    coverWord: 'TRĂNG SÁNG',
    coverPosClass: 'left-[42%] top-[16%] -translate-x-1/2',
    coverColorClass: 'text-[#ffe8ad]',
    sceneSrc: '/3d/book-pages/trang-sang-scene.webp',
    midSrc: '/3d/book-pages/trang-sang-mid.webp',
    nearSrc: '/3d/book-pages/trang-sang-near.webp',
    depthSrc: '/3d/book-pages/trang-sang-depth.webp',
    atmosphere: 'fireflies',
    relightPreset: { enabled: true, lightColor: 'rgba(255, 224, 140, 0.38)', ambient: 0.16 },
    hotspots: [
      { word: 'trăng', label: 'Ông trăng tròn', hint: 'Ông trăng tròn sáng tỏ soi rõ sân nhà em.', plane: 'scene', xPct: 65, yPct: 21 },
      { word: 'cau', label: 'Hàng cây cau', hint: 'Hàng cây cau lặng đứng soi bóng dưới ánh trăng.', plane: 'scene', xPct: 86, yPct: 34 },
      { word: 'sân', label: 'Sân nhà em', hint: 'Sân gạch làng quê ngập tràn ánh trăng vàng dịu.', plane: 'scene', xPct: 22, yPct: 66 },
      { word: 'đèn', label: 'Đèn ông sao', hint: 'Trăng khuya sáng hơn đèn, ấm áp cả góc chiếu.', plane: 'mid', xPct: 62, yPct: 68 },
      { word: 'chuối', label: 'Lá chuối đêm', hint: 'Hàng cây chuối đứng im nghe gió đêm thì thầm.', plane: 'near', xPct: 14, yPct: 22 },
      { word: 'chim', label: 'Chú chim ngủ', hint: 'Con chim quên không kêu, yên bình giữa đêm trăng.', plane: 'near', xPct: 85, yPct: 76 },
    ],
    narrationCues: [
      { lineIndex: 0, targetX: 0.55, targetY: -0.2, focusWord: 'trăng' },
      { lineIndex: 1, targetX: -0.35, targetY: 0.15, focusWord: 'sân' },
      { lineIndex: 2, targetX: 0.05, targetY: 0.1, focusWord: 'đèn' },
      { lineIndex: 3, targetX: -0.55, targetY: -0.05, focusWord: 'chuối' },
    ],
  },
};

function buildCatalog() {
  const allPassages = [
    ...parsePassages(join(ROOT, 'packages/phonics-engine/src/readings-tapdoc.ts')),
    ...parsePassages(join(ROOT, 'packages/phonics-engine/src/readings.ts')),
  ];

  const entries = {};
  let covered = 0;

  for (const p of allPassages) {
    if (HAND_TUNED_OVERRIDES[p.id]) {
      entries[p.id] = HAND_TUNED_OVERRIDES[p.id];
      covered++;
      continue;
    }

    const mfPath = join(BOOK_DIR, `${p.id}-manifest.json`);
    if (!existsSync(mfPath)) continue;

    const mf = JSON.parse(readFileSync(mfPath, 'utf8'));
    const words = extractPassageWords(p, 5);
    const anchors = mf.hotspotAnchors ?? [
      { plane: 'mid', xPct: 36, yPct: 58 },
      { plane: 'mid', xPct: 62, yPct: 60 },
      { plane: 'near', xPct: 22, yPct: 78 },
      { plane: 'near', xPct: 78, yPct: 78 },
      { plane: 'scene', xPct: 26, yPct: 38 },
    ];

    const hotspots = words.map((word, idx) => {
      const a = anchors[idx % anchors.length];
      const planeLabel = a.plane === 'near' ? 'Tiền cảnh' : a.plane === 'mid' ? 'Lớp giữa' : 'Khung cảnh';
      return {
        word,
        label: `${p.title} · ${planeLabel}`,
        hint: `Chạm để nghe đánh vần tiếng "${word}" trong bài ${p.title}.`,
        plane: a.plane,
        xPct: a.xPct,
        yPct: a.yPct,
      };
    });

    const tx = mf.titleOverlay?.xPct ?? 50;
    const ty = mf.titleOverlay?.yPct ?? 15;
    const isLightInk = mf.titleOverlay?.colorHex === '#fff7e4';
    const relight = needsRelight(p);

    entries[p.id] = {
      pageId: p.id,
      title: p.title,
      sourceTrack: 'scan_decomposed',
      coverWord: shortCoverTitle(p),
      coverPosClass: `left-[${tx}%] top-[${ty}%] -translate-x-1/2`,
      coverColorClass: isLightInk ? 'text-[#ffe8ad]' : 'text-[#2c1e16]/90',
      ...(mf.titleOverlay?.veilCss ? { coverVeil: mf.titleOverlay.veilCss } : {}),
      sceneSrc: `/3d/book-pages/${p.id}-scene.webp`,
      midSrc: `/3d/book-pages/${p.id}-mid.webp`,
      nearSrc: `/3d/book-pages/${p.id}-near.webp`,
      depthSrc: `/3d/book-pages/${p.id}-depth.webp`,
      atmosphere: pickAtmosphere(p),
      ...(relight
        ? { relightPreset: { enabled: true, lightColor: 'rgba(255, 224, 140, 0.36)', ambient: 0.14 } }
        : {}),
      hotspots,
      narrationCues: hotspots.slice(0, 4).map((h, i) => ({
        lineIndex: i,
        targetX: +Math.max(-0.65, Math.min(0.65, ((h.xPct - 50) / 50) * 0.65)).toFixed(2),
        targetY: +Math.max(-0.2, Math.min(0.2, ((h.yPct - 50) / 50) * 0.25)).toFixed(2),
        focusWord: h.word,
      })),
    };
    covered++;
  }

  const tsCode = `// AUTO-GENERATED by scripts/living-book-factory/build_book_catalog.mjs
// Covers ${covered}/${allPassages.length} Reading & Riddle Living Book Pages (Track B Hero + Track A CoreML).
import { resolveMediaUrl } from '@/lib/media-url';

export type LivingBookAtmosphere = 'none' | 'sunbeams' | 'petals' | 'rain' | 'fireflies';

export interface LivingBookHotspot {
  word: string;
  label: string;
  hint: string;
  plane: 'scene' | 'mid' | 'near';
  xPct: number;
  yPct: number;
}

export interface LivingBookNarrationCue {
  lineIndex: number;
  targetX: number;
  targetY?: number;
  focusWord?: string;
}

export interface LivingBookActorOverlay {
  src: string;
  alt: string;
  word: string;
}

export interface LivingBookPageManifest {
  pageId: string;
  title: string;
  sourceTrack: 'bespoke_3plane' | 'scan_decomposed' | 'modular_biome';
  coverWord: string;
  coverPosClass: string;
  coverColorClass: string;
  coverVeil?: string;
  sceneSrc: string;
  midSrc: string;
  nearSrc: string;
  depthSrc?: string;
  midBaseOffset?: [number, number];
  nearBaseOffset?: [number, number];
  actorOverlay?: LivingBookActorOverlay;
  atmosphere: LivingBookAtmosphere;
  relightPreset?: {
    enabled: boolean;
    lightColor: string;
    ambient: number;
  };
  hotspots: readonly LivingBookHotspot[];
  narrationCues?: readonly LivingBookNarrationCue[];
}

const RAW_LIVING_BOOK_PAGES: Record<string, LivingBookPageManifest> = ${JSON.stringify(entries, null, 2)};

export const LIVING_BOOK_PAGES: Record<string, LivingBookPageManifest> = Object.fromEntries(
  Object.entries(RAW_LIVING_BOOK_PAGES).map(([id, page]) => [
    id,
    {
      ...page,
      sceneSrc: resolveMediaUrl(page.sceneSrc),
      midSrc: resolveMediaUrl(page.midSrc),
      nearSrc: resolveMediaUrl(page.nearSrc),
      depthSrc: page.depthSrc ? resolveMediaUrl(page.depthSrc) : undefined,
    },
  ])
);

export const LIVING_BOOK_PAGE_IDS = Object.keys(LIVING_BOOK_PAGES);

export function getLivingBookPage(passageId: string): LivingBookPageManifest | null {
  return LIVING_BOOK_PAGES[passageId] ?? null;
}
`;

  writeFileSync(OUT_TS, tsCode, 'utf8');
  console.log(`Generated ${OUT_TS}: ${covered}/${allPassages.length} passages covered!`);
}

buildCatalog();
