/** Resolves a file inside public/media/ honoring Vite's configured base path. */
export function mediaUrl(filename: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}media/${filename}`;
}
