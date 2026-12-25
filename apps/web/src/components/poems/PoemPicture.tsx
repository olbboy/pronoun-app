import { cn } from '@/lib/utils';

/** A painted thing on paper: multiplied, so its paper melts into the card and only the paint is seen. */
export function PoemPicture({ name, className }: { name: string; className?: string }) {
  return (
    <img
      src={`/illustrations/${name}.webp`}
      alt=""
      draggable={false}
      decoding="async"
      className={cn('object-contain brightness-[1.12] mix-blend-multiply', className)}
    />
  );
}
