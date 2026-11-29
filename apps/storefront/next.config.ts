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

/** Product images come from Medusa (its /static folder locally, or S3 / a CDN when configured). */
function imageHosts(): URL[] {
  const urls = [process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000", process.env.MEDIA_URL]
    .filter((value): value is string => Boolean(value))
    .map((value) => new URL(value));
  return urls;
}

const nextConfig: NextConfig = {
  // Separate build folder for the automated (e2e) tests so they do not collide with the dev server
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  images: {
    localPatterns: [{ pathname: "/images/**", search: "" }],
    remotePatterns: imageHosts().map((url) => ({
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      port: url.port,
      pathname: "/**",
    })),
    // The backend runs on localhost during development; Next.js refuses private addresses unless allowed.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production" || process.env.ALLOW_LOCAL_IMAGES === "true",
    // WebP only: AVIF is a little smaller but many times slower to encode, which made first page views slow.
    formats: ["image/webp"],
    // Uploaded files get a new name when they change, so the resized versions can be kept for a long time.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default withNextIntl(nextConfig);
