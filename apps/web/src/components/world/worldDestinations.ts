import {
  Blocks,
  BookOpen,
  BookOpenText,
  Compass,
  Music,
  Sparkles,
  Wind,
  type LucideIcon,
} from 'lucide-react';

export type WorldAccent = 'coral' | 'ocean' | 'honey' | 'jade' | 'plum' | 'bamboo';

export interface WorldDestination {
  id: 'village' | 'blending' | 'tones' | 'reading' | 'poems' | 'letters' | 'explore';
  to: string;
  label: string;
  shortLabel: string;
  kidSubtitle: string;
  artwork: string;
  accent: WorldAccent;
  icon: LucideIcon;
  mobileDock: boolean;
}

/**
 * Single Source of Truth for the 7 landmarks of Ngôi Làng Vần Vui.
 * Consumed by AppShell (Mobile 5-slot dock + iPad/Desktop 7-slot dock),
 * LearningMapPage (Visual Village Landmark Strip), and LandingPage (World Preview Grid).
 */
export const WORLD_DESTINATIONS: readonly WorldDestination[] = [
  {
    id: 'village',
    to: '/hoc',
    label: 'Ngôi Làng',
    shortLabel: 'Làng học',
    kidSubtitle: 'Đường học vần từng bước',
    artwork: '/illustrations/hero-village.webp',
    accent: 'coral',
    icon: Compass,
    mobileDock: true,
  },
  {
    id: 'blending',
    to: '/ghep-van',
    label: 'Bàn Ghép Vần',
    shortLabel: 'Ghép vần',
    kidSubtitle: 'Xếp khối gỗ tạo tiếng mới',
    artwork: '/illustrations/ca.webp',
    accent: 'ocean',
    icon: Blocks,
    mobileDock: true,
  },
  {
    id: 'tones',
    to: '/thanh-dieu',
    label: 'Đồi Dấu Thanh',
    shortLabel: 'Dấu thanh',
    kidSubtitle: 'Nghe 6 dấu lên xuống vui tai',
    artwork: '/illustrations/world-tones.webp',
    accent: 'honey',
    icon: Music,
    mobileDock: false,
  },
  {
    id: 'reading',
    to: '/tap-doc',
    label: 'Góc Tập Đọc',
    shortLabel: 'Tập đọc',
    kidSubtitle: 'Tập đọc, bé ngoan & truyện kể',
    artwork: '/illustrations/world-reading.webp',
    accent: 'jade',
    icon: BookOpenText,
    mobileDock: true,
  },
  {
    id: 'poems',
    to: '/dong-tho',
    label: 'Cánh Đồng Thơ',
    shortLabel: 'Đồng thơ',
    kidSubtitle: 'Thả diều, nghe thơ, gõ nhịp',
    artwork: '/illustrations/poem-tha-dieu.webp',
    accent: 'honey',
    icon: Wind,
    mobileDock: false,
  },
  {
    id: 'letters',
    to: '/kho-chu',
    label: 'Vườn Chữ Cái',
    shortLabel: 'Vườn chữ',
    kidSubtitle: '29 chữ cái, tập tô & vần',
    artwork: '/illustrations/hoa.webp',
    accent: 'plum',
    icon: BookOpen,
    mobileDock: true,
  },
  {
    id: 'explore',
    to: '/xuong-3d',
    label: 'Khám Phá 3D',
    shortLabel: 'Khám phá',
    kidSubtitle: 'Làng quê, biển & đồ chơi',
    artwork: '/illustrations/world-workshop.webp',
    accent: 'bamboo',
    icon: Sparkles,
    mobileDock: true,
  },
] as const;

export const WORLD_ACCENT_STYLES: Record<
  WorldAccent,
  { activePill: string; iconTint: string; cardBorder: string; badgeBg: string }
> = {
  coral: {
    activePill: 'bg-coral text-primary-foreground shadow-craft-sm',
    iconTint: 'text-coral-ink',
    cardBorder: 'border-coral/30 hover:border-coral/65',
    badgeBg: 'bg-coral-soft text-coral-ink',
  },
  ocean: {
    activePill: 'bg-ocean text-primary-foreground shadow-craft-sm',
    iconTint: 'text-ocean-ink',
    cardBorder: 'border-ocean/30 hover:border-ocean/65',
    badgeBg: 'bg-ocean-soft text-ocean-ink',
  },
  honey: {
    activePill: 'bg-honey text-foreground shadow-craft-sm',
    iconTint: 'text-honey-ink',
    cardBorder: 'border-honey/45 hover:border-honey',
    badgeBg: 'bg-honey-soft text-honey-ink',
  },
  jade: {
    activePill: 'bg-jade text-primary-foreground shadow-craft-sm',
    iconTint: 'text-jade-ink',
    cardBorder: 'border-jade/30 hover:border-jade/65',
    badgeBg: 'bg-jade-soft text-jade-ink',
  },
  plum: {
    activePill: 'bg-plum text-primary-foreground shadow-craft-sm',
    iconTint: 'text-plum-ink',
    cardBorder: 'border-plum/30 hover:border-plum/65',
    badgeBg: 'bg-plum-soft text-plum-ink',
  },
  bamboo: {
    activePill: 'bg-bamboo text-primary-foreground shadow-craft-sm',
    iconTint: 'text-bamboo-ink',
    cardBorder: 'border-bamboo/30 hover:border-bamboo/65',
    badgeBg: 'bg-bamboo-soft text-bamboo-ink',
  },
};

export function getMobileDockDestinations(): readonly WorldDestination[] {
  return WORLD_DESTINATIONS.filter((d) => d.mobileDock);
}

export function getTabletDesktopDockDestinations(): readonly WorldDestination[] {
  return WORLD_DESTINATIONS;
}

export function getExploreLandmarks(): readonly WorldDestination[] {
  return WORLD_DESTINATIONS.filter((d) => d.id !== 'village');
}

export function isDestinationActive(pathname: string, to: string): boolean {
  if (to === '/hoc') {
    return pathname === '/hoc' || pathname.startsWith('/bai-hoc/');
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}
