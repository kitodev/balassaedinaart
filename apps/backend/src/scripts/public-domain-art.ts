import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateProductsWorkflow, uploadFilesWorkflow } from "@medusajs/medusa/core-flows"
import sharp from "sharp"

/**
 * Replaces the generated demo pictures with public-domain paintings from Wikimedia Commons.
 * Run (backend folder): npm run demo:art
 *
 * DEMO ONLY: these are works by Kandinsky, Delaunay and Hilma af Klint (all public domain).
 * Replace them with photos of Edina's own paintings before the shop goes live.
 */
const ARTWORKS: Record<string, { file: string; credit: string }> = {
  "golden-dawn": {
    file: "File:In the Bright Oval by Wassily Kandinsky, 1925 AD, oil on cardboard - Museo Nacional Centro de Arte Reina Sofía - DSC08769.JPG",
    credit: "Wassily Kandinsky, In the Bright Oval (1925) – public domain, Wikimedia Commons",
  },
  "quiet-sea": {
    file: "File:'Untitled Improvisation III' by Wassily Kandinsky, 1914, LACMA.JPG",
    credit: "Wassily Kandinsky, Untitled Improvisation III (1914) – public domain, Wikimedia Commons",
  },
  "rose-garden": {
    file: "File:Hilma af Klint, Poppy.jpg",
    credit: "Hilma af Klint, Poppy – public domain, Wikimedia Commons",
  },
  "forest-light": {
    file: "File:Delaunay - Fenétre Sur La Ville PA291181.jpg",
    credit: "Robert Delaunay, Fenêtre sur la ville – public domain, Wikimedia Commons",
  },
  "midnight-gold": {
    file: "File:Vassily Kandinsky, 1926 - Several Circles, Gugg 0910 25.jpg",
    credit: "Wassily Kandinsky, Several Circles (1926) – public domain, Wikimedia Commons",
  },
  "lavender-dream": {
    file: "File:Les dix plus grands serie IV.jpg",
    credit: "Hilma af Klint, The Ten Largest No. IV (1907) – public domain, Wikimedia Commons",
  },
}

const WIDTH = 1600
// Wikimedia asks automated clients to identify themselves.
const HEADERS = { "User-Agent": "BalassaEdinaArts-demo-seed/1.0 (local development)" }

async function download(title: string): Promise<Buffer> {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url" +
    `&iiurlwidth=${WIDTH}&titles=${encodeURIComponent(title)}`
  const info = (await (await fetch(api, { headers: HEADERS })).json()) as {
    query: { pages: Record<string, { imageinfo?: { thumburl?: string; url: string }[] }> }
  }
  const image = Object.values(info.query.pages)[0]?.imageinfo?.[0]
  if (!image) throw new Error(`Not found on Wikimedia Commons: ${title}`)
  const response = await fetch(image.thumburl ?? image.url, { headers: HEADERS })
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${title}`)
  return Buffer.from(await response.arrayBuffer())
}

/** The whole painting plus two detail crops (for the gallery thumbnails and the zoom). */
async function views(handle: string, source: Buffer) {
  const full = await sharp(source).rotate().resize({ width: WIDTH, withoutEnlargement: true }).toBuffer()
  const { width = WIDTH, height = WIDTH } = await sharp(full).metadata()
  const half = { width: Math.round(width / 2), height: Math.round(height / 2) }
  const crops = [
    null,
    { left: Math.round(width * 0.12), top: Math.round(height * 0.15), ...half },
    { left: Math.round(width * 0.45), top: Math.round(height * 0.45), ...half },
  ]
  return Promise.all(
    crops.map(async (crop, index) => ({
      filename: `${handle}-art-${index + 1}.webp`,
      mimeType: "image/webp",
      content: (await (crop ? sharp(full).extract(crop).resize(width, height) : sharp(full))
        .webp({ quality: 86 })
        .toBuffer()).toString("base64"),
      access: "public" as const,
    }))
  )
}

export default async function usePublicDomainArt({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["id", "handle", "metadata"],
    filters: { handle: Object.keys(ARTWORKS) },
  })

  for (const product of products) {
    const artwork = ARTWORKS[product.handle]
    try {
      const files = await views(product.handle, await download(artwork.file))
      const { result: uploaded } = await uploadFilesWorkflow(container).run({ input: { files } })
      await updateProductsWorkflow(container).run({
        input: {
          products: [
            {
              id: product.id,
              thumbnail: uploaded[0].url,
              images: uploaded.map((file) => ({ url: file.url })),
              metadata: { ...(product.metadata ?? {}), image_credit: artwork.credit },
            },
          ],
        },
      })
      logger.info(`✓ ${product.handle}: ${artwork.credit}`)
    } catch (error) {
      logger.error(`✗ ${product.handle}: ${(error as Error).message}`)
    }
  }

  const missing = Object.keys(ARTWORKS).filter((handle) => !products.some((p) => p.handle === handle))
  if (missing.length) logger.warn(`Products not found (skipped): ${missing.join(", ")}`)
  logger.info("Done. Restart `npm run dev` if it was running, then reload the shop.")
}
