import { cn } from '@/lib/utils';
import type { AvatarId } from '@vanvui/shared-contracts';

export interface BuddyMeta {
  id: AvatarId;
  name: string;
  tagline: string;
  image: string;
  bgClass: string;
}

export const BUDDY_AVATARS: readonly BuddyMeta[] = [
  {
    id: 'ga-nang',
    name: 'Gà Nắng',
    tagline: 'Vui tính, thích gáy chữ',
    image: '/illustrations/mascot-ga-nang.webp',
    bgClass: 'bg-honey-soft',
  },
  {
    id: 'tho-bong',
    name: 'Thỏ Bông',
    tagline: 'Tai dài lắng nghe cực tinh',
    image: '/illustrations/tho.webp',
    bgClass: 'bg-coral-soft',
  },
  {
    id: 'meo-muop',
    name: 'Mèo Mướp',
    tagline: 'Dịu dàng, yêu đọc truyện',
    image: '/illustrations/meo.webp',
    bgClass: 'bg-honey-soft',
  },
  {
    id: 'cun-con',
    name: 'Bò Sữa',
    tagline: 'Hiền lành, chăm chỉ mỗi ngày',
    image: '/illustrations/bo.webp',
    bgClass: 'bg-bamboo-soft',
  },
  {
    id: 'cao-nho',
    name: 'Cua Đỏ',
    tagline: 'Nhanh nhẹn, mê ghép vần',
    image: '/illustrations/cua.webp',
    bgClass: 'bg-ocean-soft',
  },
  {
    id: 'gau-truc',
    name: 'Vịt Vàng',
    tagline: 'Thích hát 6 dấu thanh',
    image: '/illustrations/vit.webp',
    bgClass: 'bg-ocean-soft',
  },
] as const;

export function getBuddyMeta(id?: string): BuddyMeta {
  return BUDDY_AVATARS.find((b) => b.id === id) ?? BUDDY_AVATARS[0]!;
}

export function IllustrationFrame({
  illustrationKey,
  alt,
  className,
  priority = false,
}: {
  illustrationKey?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const src = illustrationKey
    ? `/illustrations/${illustrationKey}.webp`
    : '/illustrations/mascot-ga-nang.webp';

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-card outline outline-1 -outline-offset-1 outline-black/10',
        className
      )}
    >
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.dataset.fallbackApplied) {
            img.dataset.fallbackApplied = '1';
            img.src = '/illustrations/mascot-ga-nang.webp';
          }
        }}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
