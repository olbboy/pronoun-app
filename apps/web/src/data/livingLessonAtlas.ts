import { resolveMediaUrl } from '@/lib/media-url';
import type { WordItem } from '@vanvui/phonics-engine';
import type { LivingBookAtmosphere, LivingBookPageManifest } from './livingBookPages';

interface BiomeWorld {
  id: string;
  label: string;
  sceneSrc: string;
  nearSrc: string;
  coverColorClass: string;
  coverVeil?: string;
  atmosphere: LivingBookAtmosphere;
  relightPreset?: { enabled: boolean; lightColor: string; ambient: number };
}

/**
 * 12 Curated Vietnamese Biome Worlds reusing our cleanest verified z-scene & z-near
 * planes (ZERO duplicate biome storage overhead on Cloudflare Free!).
 */
const BIOME_WORLDS: Record<string, BiomeWorld> = {
  village: {
    id: 'village',
    label: 'Làng Xuân',
    sceneSrc: '/3d/parallax/s1-scene.webp',
    nearSrc: '/3d/parallax/s1-near.webp',
    coverColorClass: 'text-[#2c1e16]/90',
    atmosphere: 'petals',
  },
  school: {
    id: 'school',
    label: 'Sân Trường',
    sceneSrc: '/3d/book-pages/td-01-scene.webp',
    nearSrc: '/3d/book-pages/td-01-near.webp',
    coverColorClass: 'text-[#2c1e16]/90',
    atmosphere: 'sunbeams',
  },
  orchard: {
    id: 'orchard',
    label: 'Vườn Quả',
    sceneSrc: '/3d/book-pages/chim-sau-scene.webp',
    nearSrc: '/3d/book-pages/chim-sau-near.webp',
    coverColorClass: 'text-[#2c1e16]/90',
    atmosphere: 'petals',
  },
  veranda: {
    id: 'veranda',
    label: 'Hiên Nhà Ấm',
    sceneSrc: '/illustrations/hero-village.webp',
    nearSrc: '/3d/book-pages/td-01-near.webp',
    coverColorClass: 'text-[#2c1e16]/90',
    atmosphere: 'sunbeams',
  },
  workshop: {
    id: 'workshop',
    label: 'Xưởng Gỗ',
    sceneSrc: '/3d/parallax/s2-scene.webp',
    nearSrc: '/3d/parallax/s2-near.webp',
    coverColorClass: 'text-[#fff7e4]',
    coverVeil: 'radial-gradient(closest-side, rgba(38, 22, 10, 0.52), rgba(38, 22, 10, 0))',
    atmosphere: 'sunbeams',
  },
  ocean: {
    id: 'ocean',
    label: 'Vịnh Trăng',
    sceneSrc: '/3d/parallax/s3-scene.webp',
    nearSrc: '/3d/parallax/s3-near.webp',
    coverColorClass: 'text-[#ffe8ad]',
    atmosphere: 'fireflies',
    relightPreset: { enabled: true, lightColor: 'rgba(255, 224, 140, 0.34)', ambient: 0.14 },
  },
  night: {
    id: 'night',
    label: 'Đêm Trăng',
    sceneSrc: '/3d/book-pages/trang-sang-scene.webp',
    nearSrc: '/3d/book-pages/trang-sang-near.webp',
    coverColorClass: 'text-[#ffe8ad]',
    atmosphere: 'fireflies',
    relightPreset: { enabled: true, lightColor: 'rgba(255, 224, 140, 0.36)', ambient: 0.15 },
  },
  rain: {
    id: 'rain',
    label: 'Mưa Quê',
    sceneSrc: '/3d/book-pages/cai-bong-scene.webp',
    nearSrc: '/3d/book-pages/cai-bong-near.webp',
    coverColorClass: 'text-[#2c1e16]/90',
    atmosphere: 'rain',
  },
};

const ACTOR_BY_KEY: Record<string, { src: string; biome: string }> = {
  'banh-mi': { src: '/3d/actors/banh-mi.webp', biome: 'veranda' },
  bo: { src: '/3d/actors/bo.webp', biome: 'school' },
  buoi: { src: '/3d/actors/buoi.webp', biome: 'orchard' },
  ca: { src: '/3d/actors/ca.webp', biome: 'village' },
  cam: { src: '/3d/actors/cam.webp', biome: 'orchard' },
  chuoi: { src: '/3d/actors/chuoi.webp', biome: 'orchard' },
  cua: { src: '/3d/actors/cua.webp', biome: 'ocean' },
  'den-long': { src: '/3d/actors/den-long.webp', biome: 'night' },
  ga: { src: '/3d/actors/ga.webp', biome: 'village' },
  ghe: { src: '/3d/actors/ghe.webp', biome: 'workshop' },
  hoa: { src: '/3d/actors/hoa.webp', biome: 'orchard' },
  khe: { src: '/3d/actors/khe.webp', biome: 'orchard' },
  'mat-troi': { src: '/3d/actors/mat-troi.webp', biome: 'school' },
  meo: { src: '/3d/actors/meo.webp', biome: 'veranda' },
  nha: { src: '/3d/actors/nha.webp', biome: 'village' },
  tho: { src: '/3d/actors/tho.webp', biome: 'orchard' },
  tre: { src: '/3d/actors/tre.webp', biome: 'village' },
  vit: { src: '/3d/actors/vit.webp', biome: 'rain' },
  'toy-chong': { src: '/3d/actors/toy-chong.webp', biome: 'workshop' },
  'toy-chuong': { src: '/3d/actors/toy-chuong.webp', biome: 'workshop' },
  'toy-den': { src: '/3d/actors/toy-den.webp', biome: 'night' },
  'toy-dieu': { src: '/3d/actors/toy-dieu.webp', biome: 'school' },
  'toy-thuyen': { src: '/3d/actors/toy-thuyen.webp', biome: 'ocean' },
  'toy-trong': { src: '/3d/actors/toy-trong.webp', biome: 'workshop' },
};

function pickActorForWord(wordItem: WordItem): { key: string; src: string; biome: string } {
  if (wordItem.illustrationKey && ACTOR_BY_KEY[wordItem.illustrationKey]) {
    return { key: wordItem.illustrationKey, ...ACTOR_BY_KEY[wordItem.illustrationKey]! };
  }
  const w = wordItem.word.normalize('NFC').toLowerCase();
  if (/thuyền|buồm|biển|sóng|cá|cua/.test(w)) return { key: 'toy-thuyen', ...ACTOR_BY_KEY['toy-thuyen']! };
  if (/diều|gió|mây|trời/.test(w)) return { key: 'toy-dieu', ...ACTOR_BY_KEY['toy-dieu']! };
  if (/chuông|trống|gõ/.test(w)) return { key: 'toy-chuong', ...ACTOR_BY_KEY['toy-chuong']! };
  if (/đèn|trăng|sao|đêm/.test(w)) return { key: 'toy-den', ...ACTOR_BY_KEY['toy-den']! };
  if (/chong|xoay|quạt/.test(w)) return { key: 'toy-chong', ...ACTOR_BY_KEY['toy-chong']! };
  if (/hoa|hồng|lá|cây|vườn|búp/.test(w)) return { key: 'hoa', ...ACTOR_BY_KEY.hoa! };
  if (/bánh|phở|cơm|quả|cam|chuối|bưởi|mướp|chùm/.test(w)) return { key: 'cam', ...ACTOR_BY_KEY.cam! };
  if (/bò|dê|cừu|trâu|chó|mèo|gà|vịt|chim|thỏ|kiến/.test(w)) return { key: 'tho', ...ACTOR_BY_KEY.tho! };
  if (/ghế|bàn|sách|quyển|viết|cặp|kẻ|quà|bi|rìu/.test(w)) return { key: 'ghe', ...ACTOR_BY_KEY.ghe! };
  if (wordItem.category === 'Gia đình') return { key: 'nha', ...ACTOR_BY_KEY.nha! };
  if (wordItem.category === 'Thức ăn') return { key: 'banh-mi', ...ACTOR_BY_KEY['banh-mi']! };
  if (wordItem.category === 'Động vật') return { key: 'ga', ...ACTOR_BY_KEY.ga! };
  if (wordItem.category === 'Thiên nhiên') return { key: 'tre', ...ACTOR_BY_KEY.tre! };
  return { key: 'toy-trong', ...ACTOR_BY_KEY['toy-trong']! };
}

/**
 * Builds a tailored 2.5D Modular Living Word-Story World for ANY of the 125 Full Edition
 * + 23 Preschool lessons (148/148 lessons = 100% coverage!).
 */
export function getLivingLessonPage(wordItem: WordItem, lessonTitle?: string): LivingBookPageManifest {
  const picked = pickActorForWord(wordItem);
  const biome = BIOME_WORLDS[picked.biome] ?? BIOME_WORLDS.village!;

  return {
    pageId: `lesson-word-${wordItem.slug}`,
    title: lessonTitle ? `${wordItem.word} · ${lessonTitle}` : wordItem.word,
    sourceTrack: 'modular_biome',
    coverWord: wordItem.word.toUpperCase(),
    coverPosClass: 'left-[50%] top-[13%] -translate-x-1/2',
    coverColorClass: biome.coverColorClass,
    coverVeil: biome.coverVeil,
    sceneSrc: resolveMediaUrl(biome.sceneSrc),
    midSrc: '',
    nearSrc: resolveMediaUrl(biome.nearSrc),
    actorOverlay: {
      src: resolveMediaUrl(picked.src),
      alt: wordItem.meaning,
      word: wordItem.word,
    },
    atmosphere: biome.atmosphere,
    relightPreset: biome.relightPreset,
    hotspots: [
      {
        word: wordItem.word,
        label: wordItem.category,
        hint: wordItem.sentence,
        plane: 'mid',
        xPct: 50,
        yPct: 76,
      },
    ],
  };
}
