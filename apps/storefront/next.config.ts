import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://js.stripe.com")',
  },
];

/**
 * Where product images may be loaded from: the public bucket (MEDIA_URL, e.g. Cloudflare R2) in the cloud, the
 * backend's /static folder locally. Read at build time, so it cannot use the runtime-only BACKEND_URL binding.
 */
function imageHosts(): URL[] {
  const localBackend = process.env.VERCEL ? undefined : (process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000");
  const urls = [localBackend, process.env.MEDIA_URL]
    .filter((value): value is string => Boolean(value))
    .map((value) => new URL(value));
  return urls;
}

const nextConfig: NextConfig = {
  // Separate build folder for the automated (e2e) tests so they do not collide with the dev server
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  images: {
    // On Vercel (services): Vercel's image API, see lib/image-loader.ts and the "images" section of /vercel.json
    ...(process.env.VERCEL ? { loader: "custom" as const, loaderFile: "./lib/image-loader.ts" } : {}),
    qualities: [75, 90],
    localPatterns: [{ pathname: "/images/**", search: "" }],
    remotePatterns: [
      ...imageHosts().map((url) => ({
        protocol: url.protocol.replace(":", "") as "http" | "https",
        hostname: url.hostname,
        port: url.port,
        pathname: "/**",
      })),
      // Pictures uploaded on Vercel live in the project's Blob store (see apps/backend/src/modules/file-vercel-blob)
      { protocol: "https" as const, hostname: "*.public.blob.vercel-storage.com", pathname: "/products/**" },
    ],
    // The backend runs on localhost during development; Next.js refuses private addresses unless allowed.
    // (also in a local production preview, when the backend itself is on this machine)
    dangerouslyAllowLocalIP:
      process.env.NODE_ENV !== "production" ||
      process.env.ALLOW_LOCAL_IMAGES === "true" ||
      imageHosts().some((url) => ["localhost", "127.0.0.1"].includes(url.hostname)),
    // WebP only: AVIF is a little smaller but many times slower to encode, which made first page views slow.
    formats: ["image/webp"],
    // Uploaded files get a new name when they change, so the resized versions can be kept for a long time.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default withNextIntl(nextConfig);
