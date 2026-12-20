/**
 * Resolves static media asset URLs (`/3d/*`, `/audio/*`, `/illustrations/*`).
 * Defaults to local/Cloudflare Pages origin (`""`), and seamlessly routes to a
 * Cloudflare R2 Free (`10 GB`, zero egress) custom domain when `VITE_MEDIA_BASE_URL` is set.
 */
const MEDIA_BASE = (import.meta.env.VITE_MEDIA_BASE_URL ?? '').trim().replace(/\/+$/, '');

export function resolveMediaUrl(path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return MEDIA_BASE ? `${MEDIA_BASE}${normalized}` : normalized;
}
