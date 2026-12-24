import type { RelightSurfaceHandle } from '@/components/three/paintRelightEngine';
import { cn } from '@/lib/utils';
import { useCallback, useEffect, useRef, useState } from 'react';

interface PoemPaintingProps {
  illustrationKey: string;
  alt: string;
  /** Which part of the square painting a lower frame keeps: 0 its top, 1 its foot. */
  focus: number;
  /** 0 to 1 while the poem is read: the sun crosses the painting with the voice. null when quiet. */
  progress: number | null;
  className?: string;
}

const MAP_SIZE = 320;

/** Box blur, twice, on one channel. Enough to turn brushwork into soft relief. */
function blur(source: Float32Array, size: number, radius: number): Float32Array {
  let from = source;
  for (let pass = 0; pass < 2; pass += 1) {
    for (const [step, stride] of [[1, size], [size, 1]] as const) {
      const to = new Float32Array(from.length);
      for (let row = 0; row < size; row += 1) {
        let sum = 0;
        const at = (i: number) => from[row * stride + Math.min(size - 1, Math.max(0, i)) * step]!;
        for (let i = -radius; i <= radius; i += 1) sum += at(i);
        for (let i = 0; i < size; i += 1) {
          to[row * stride + i * step] = sum / (radius * 2 + 1);
          sum += at(i + radius + 1) - at(i - radius);
        }
      }
      from = to;
    }
  }
  return from;
}

/**
 * Derives the relief of a watercolour from the painting itself, so 24 paintings need no extra files.
 * Broad shapes come from a wide blur, brush edges from a narrow one.
 */
function reliefMaps(image: HTMLImageElement): { depth: string; normal: string; roughness: string } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = MAP_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, MAP_SIZE, MAP_SIZE);
  const pixels = ctx.getImageData(0, 0, MAP_SIZE, MAP_SIZE);
  const light = new Float32Array(MAP_SIZE * MAP_SIZE);
  for (let i = 0; i < light.length; i += 1) {
    const [r, g, b] = [pixels.data[i * 4]!, pixels.data[i * 4 + 1]!, pixels.data[i * 4 + 2]!];
    // Paint stands above bare cream paper: the more colour, the higher.
    const colour = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    light[i] = 0.45 * colour + 0.55 * ((0.3 * r + 0.59 * g + 0.11 * b) / 255);
  }
  const broad = blur(light, MAP_SIZE, 9);
  const fine = blur(light, MAP_SIZE, 1);
  const height = broad.map((value, i) => value * 0.72 + fine[i]! * 0.28);

  const write = (pixel: (i: number) => readonly [number, number, number]) => {
    for (let i = 0; i < height.length; i += 1) {
      const [r, g, b] = pixel(i);
      pixels.data.set([r, g, b, 255], i * 4);
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas.toDataURL('image/png');
  };
  const sample = (x: number, y: number) =>
    height[Math.min(MAP_SIZE - 1, Math.max(0, y)) * MAP_SIZE + Math.min(MAP_SIZE - 1, Math.max(0, x))]!;

  return {
    depth: write((i) => {
      const value = 90 + height[i]! * 90;
      return [value, value, value];
    }),
    normal: write((i) => {
      const x = i % MAP_SIZE;
      const y = Math.floor(i / MAP_SIZE);
      const nx = (sample(x - 1, y) - sample(x + 1, y)) * 7;
      const ny = (sample(x, y + 1) - sample(x, y - 1)) * 7;
      const length = Math.hypot(nx, ny, 1);
      return [128 + (nx / length) * 127, 128 + (ny / length) * 127, 128 + 127 / length];
    }),
    roughness: write(() => [214, 214, 214]),
  };
}

/**
 * The painting of a poem, lit by a sun the child can move with a finger. The plain picture is always
 * underneath: it is all that shows without WebGL or when the family prefers reduced motion.
 */
export function PoemPainting({ illustrationKey, alt, focus, progress, className }: PoemPaintingProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<RelightSurfaceHandle | null>(null);
  const sunRef = useRef({ x: -0.35, y: 0.45, toX: -0.35, toY: 0.45, frame: 0 });
  const [lit, setLit] = useState(false);
  const src = `/illustrations/${illustrationKey}.webp`;

  /** Glides the sun to a new place, and stops drawing once it is there. */
  const moveSun = useCallback((x: number, y: number) => {
    const sun = sunRef.current;
    sun.toX = x;
    sun.toY = y;
    if (sun.frame) return;
    const glide = () => {
      sun.x += (sun.toX - sun.x) * 0.14;
      sun.y += (sun.toY - sun.y) * 0.14;
      surfaceRef.current?.setLight(sun.x, sun.y);
      sun.frame =
        surfaceRef.current && Math.hypot(sun.toX - sun.x, sun.toY - sun.y) > 0.004 ? requestAnimationFrame(glide) : 0;
    };
    sun.frame = requestAnimationFrame(glide);
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!frame || !canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let gone = false;
    let surface: RelightSurfaceHandle | null = null;
    // The canvas covers the frame as the picture does: square, cut off by the frame at the same place.
    const fit = () => surface?.resize(canvas.clientWidth, canvas.clientHeight);
    const observer = new ResizeObserver(fit);

    const image = new Image();
    image.onload = async () => {
      // Without the light (offline, first visit) the painting itself is still there.
      const engine = await import('@/components/three/paintRelightEngine').catch(() => null);
      if (gone || !engine) return;
      surface = engine.createRelightSurface(canvas);
      if (!surface) return;
      surfaceRef.current = surface;
      fit();
      observer.observe(frame);
      try {
        await surface.loadMaps({ paint: src, ...reliefMaps(image), metal: 0 });
        surface.setLight(sunRef.current.x, sunRef.current.y);
        if (!gone) setLit(true);
      } catch {
        // The plain painting stays.
      }
    };
    image.src = src;

    return () => {
      gone = true;
      observer.disconnect();
      surface?.dispose();
      surfaceRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    if (progress === null) return;
    moveSun(-0.95 + 1.9 * progress, 0.1 + 0.6 * Math.sin(Math.PI * progress));
  }, [progress, moveSun]);

  function followPointer(event: React.PointerEvent<HTMLDivElement>) {
    const box = canvasRef.current?.getBoundingClientRect();
    if (progress !== null || !box) return;
    moveSun(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2
    );
  }

  return (
    <div
      ref={frameRef}
      onPointerMove={followPointer}
      onPointerDown={followPointer}
      className={cn('relative aspect-square w-full overflow-hidden rounded-[28px] bg-card shadow-craft-lg', className)}
    >
      <img
        src={src}
        alt={alt}
        decoding="async"
        onError={(event) => {
          const img = event.currentTarget;
          if (!img.src.endsWith('/hero-village.webp')) img.src = '/illustrations/hero-village.webp';
        }}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: `50% ${focus * 100}%` }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ top: `${focus * 100}%`, transform: `translateY(${focus * -100}%)` }}
        className={cn(
          'pointer-events-none absolute left-0 aspect-square w-full transition-opacity duration-500',
          lit ? 'opacity-75' : 'opacity-0'
        )}
      />
      <span className="pointer-events-none absolute inset-0 rounded-[28px] outline outline-1 -outline-offset-1 outline-black/10" />
    </div>
  );
}
