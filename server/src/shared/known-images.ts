/**
 * The only filenames we have real photography for. Anything else should
 * resolve to `null` at the API boundary so the front-end shows its branded
 * placeholder instead of a broken <img> pointing at a file that was never
 * uploaded — see prisma/seed.ts, which copies exactly these files into
 * uploads/.
 */
export const REAL_IMAGE_FILENAMES = new Set(["coconut-stand.jpg", "bouquet-blue-hero.jpg", "kiwi-slice.jpg", "space-candle.jpg"]);

export function hasRealImage(filenameOrKey: string): boolean {
  return REAL_IMAGE_FILENAMES.has(filenameOrKey);
}
