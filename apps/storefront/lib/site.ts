// Basic facts about the site – editable in one place.
export const site = {
  name: "Balassa Edina Arts",
  artist: "Balassa Edina",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:8000").replace(/\/$/, ""),
  email: "hello@balassaedinaarts.com",
  instagram: "https://www.instagram.com/",
  pinterest: "https://www.pinterest.com/",
};

/** Main navigation; the labels live in the translation files (namespace "nav"). */
export const nav = [
  { href: "/", key: "home" },
  { href: "/gallery", key: "shop" },
  { href: "/sold", key: "sold" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
] as const;

/** Legal / information pages; the texts live in the translation files (namespace "info"). */
export const infoPages = ["terms", "privacy", "shipping", "returns", "imprint"] as const;
export type InfoPage = (typeof infoPages)[number];
