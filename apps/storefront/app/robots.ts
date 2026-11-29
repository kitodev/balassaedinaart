import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

const privatePaths = ["/api", "/cart", "/checkout", "/order", "/account"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [...privatePaths, ...privatePaths.map((path) => `/en${path}`)],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
