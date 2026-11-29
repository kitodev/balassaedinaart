/** The demo paintings. Base content is German (de-CH); `en` holds the English translation. Prices in CHF. */
export type DemoPainting = {
  handle: string
  title: string
  size: [width: number, height: number]
  price: number
  /** Surcharge for a frame; null = can only be ordered without a frame. */
  framePrice: number | null
  sold?: boolean
  featured?: boolean
  de: { subtitle: string; material: string }
  en: { subtitle: string; material: string }
}

export const DEMO_PAINTINGS: DemoPainting[] = [
  {
    handle: "golden-dawn",
    title: "Golden Dawn",
    size: [80, 100],
    price: 480,
    framePrice: 60,
    featured: true,
    de: { subtitle: "Warme Erdtöne und feine Schichten aus Blattgold.", material: "Acryl, Strukturpaste, Blattgold auf Leinwand" },
    en: { subtitle: "Warm earth tones and fine layers of gold leaf.", material: "Acrylic, texture paste, gold leaf on canvas" },
  },
  {
    handle: "quiet-sea",
    title: "Quiet Sea",
    size: [60, 80],
    price: 360,
    framePrice: 50,
    featured: true,
    de: { subtitle: "Ruhige Blau- und Sandtöne – die Stille der Küste.", material: "Acryl, Strukturpaste auf Leinwand" },
    en: { subtitle: "Calm shades of blue and sand – the stillness of the coast.", material: "Acrylic, texture paste on canvas" },
  },
  {
    handle: "rose-garden",
    title: "Rose Garden",
    size: [50, 70],
    price: 260,
    framePrice: 45,
    featured: true,
    de: { subtitle: "Sanfte Rosatöne und Bronzetexturen.", material: "Acryl, Bronzepigment auf Leinwand" },
    en: { subtitle: "Soft pink tones and bronze textures.", material: "Acrylic, bronze pigment on canvas" },
  },
  {
    handle: "forest-light",
    title: "Forest Light",
    size: [100, 120],
    price: 890,
    framePrice: 90,
    de: { subtitle: "Grün- und Beigetöne mit durchscheinendem Licht.", material: "Acryl, Strukturpaste, Blattgold auf Leinwand" },
    en: { subtitle: "Greens and beiges with filtering light.", material: "Acrylic, texture paste, gold leaf on canvas" },
  },
  {
    handle: "midnight-gold",
    title: "Midnight Gold",
    size: [70, 70],
    price: 540,
    framePrice: 55,
    sold: true,
    de: { subtitle: "Der Kontrast von tiefem Anthrazit und warmem Gold.", material: "Acryl, Blattgold auf Leinwand" },
    en: { subtitle: "The contrast of deep charcoal and warm gold.", material: "Acrylic, gold leaf on canvas" },
  },
  {
    handle: "lavender-dream",
    title: "Lavender Dream",
    size: [40, 50],
    price: 220,
    framePrice: null,
    de: { subtitle: "Pastellviolett und milchweisse Schichten.", material: "Acryl auf Leinwand" },
    en: { subtitle: "Layers of pastel purple and milky white.", material: "Acrylic on canvas" },
  },
]

export const DEMO_DESCRIPTION = {
  de: "In mehreren Schichten mit Spachtel und Pinsel aufgetragene Acrylfarbe, mit Strukturpaste modellierte Oberflächen. Die Kanten sind mitgemalt – das Bild lässt sich auch ohne Rahmen aufhängen.\n\nDemo-Gemälde – ersetze es im Admin durch dein eigenes Werk.",
  en: "Acrylic paint applied in many layers with palette knife and brush, with surfaces modelled in texture paste. The edges are painted too, so the piece can be hung without a frame.\n\nDemo painting – replace it with your own work in the admin.",
}
