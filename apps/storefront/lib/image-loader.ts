/**
 * Image URLs on Vercel. With "services" (see /vercel.json) the platform does not route Next.js' /_next/image
 * endpoint, so pictures go straight to Vercel's image optimization API (/_vercel/image), configured by the
 * "images" section of /vercel.json. Its sizes and qualities must list every width and quality used here.
 * Locally the normal Next.js optimizer is used (next.config.ts only selects this loader on Vercel).
 */
export default function vercelImageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  return `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality ?? 75}`;
}
