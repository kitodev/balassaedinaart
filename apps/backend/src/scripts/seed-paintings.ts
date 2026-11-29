import type { CreateTranslationDTO, ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, ProductStatus } from "@medusajs/framework/utils"
import {
  createCollectionsWorkflow,
  createInventoryItemsWorkflow,
  createProductsWorkflow,
  createTranslationsWorkflow,
  uploadFilesWorkflow,
} from "@medusajs/medusa/core-flows"
import sharp from "sharp"
import { CURRENCY, FRAMES, LOCALES } from "../lib/shop"
import { PALETTES, abstractArtSvg } from "./abstract-art"
import { DEMO_DESCRIPTION, DEMO_PAINTINGS, type DemoPainting } from "./demo-paintings"

const FRAME_OPTION = { de: "Rahmen", en: "Frame" }
const FEATURED_COLLECTION = { handle: "featured", de: "Ausgewählte Werke", en: "Featured works" }
const IMAGE_WIDTH = 1200

/** Three images per painting: the whole piece plus two detail crops, so the gallery counter and thumbnails show. */
async function paintingImages(painting: DemoPainting, index: number) {
  const [width, height] = painting.size
  const imageHeight = Math.round((IMAGE_WIDTH * height) / width)
  const full = await sharp(Buffer.from(abstractArtSvg(IMAGE_WIDTH, imageHeight, PALETTES[index], 1000 + index * 31)))
    .png()
    .toBuffer()
  const half = { width: Math.round(IMAGE_WIDTH / 2), height: Math.round(imageHeight / 2) }
  const views = [
    null,
    { left: Math.round(IMAGE_WIDTH * 0.1), top: Math.round(imageHeight * 0.15), ...half },
    { left: Math.round(IMAGE_WIDTH / 2), top: Math.round(imageHeight / 2), ...half },
  ]
  return Promise.all(
    views.map(async (crop, order) => {
      const image = crop ? sharp(full).extract(crop).resize(IMAGE_WIDTH, imageHeight) : sharp(full)
      const buffer = await image.webp({ quality: 85 }).toBuffer()
      return {
        filename: `${painting.handle}-${order + 1}.webp`,
        mimeType: "image/webp",
        content: buffer.toString("base64"),
        access: "public" as const,
      }
    })
  )
}

/**
 * Creates the demo paintings (skips the ones that already exist).
 * Run: npm run seed:demo   – the demo paintings can be deleted in the admin later.
 *
 * Every painting is one product with the option "Rahmen" (frame): one variant per frame choice, priced
 * separately. All variants share ONE inventory item with stock 1, because each painting exists only once.
 */
export default async function seedPaintings({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const {
    data: [store],
  } = await query.graph({ entity: "store", fields: ["default_sales_channel_id"] })
  const salesChannelId = store?.default_sales_channel_id
  const {
    data: [shippingProfile],
  } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  const {
    data: [atelier],
  } = await query.graph({ entity: "stock_location", fields: ["id"] })
  if (!salesChannelId || !shippingProfile || !atelier) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Run `medusa db:migrate` first: the store is not set up yet.")
  }

  const translations: CreateTranslationDTO[] = []
  const english = (reference: string, reference_id: string, values: Record<string, string>) =>
    translations.push({ reference, reference_id, locale_code: LOCALES.english, translations: values })

  const { data: collections } = await query.graph({
    entity: "product_collection",
    fields: ["id"],
    filters: { handle: FEATURED_COLLECTION.handle },
  })
  let featuredId = collections[0]?.id
  if (!featuredId) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: [{ title: FEATURED_COLLECTION.de, handle: FEATURED_COLLECTION.handle }] },
    })
    featuredId = result[0].id
    english("product_collection", featuredId, { title: FEATURED_COLLECTION.en })
  }

  for (const [index, painting] of DEMO_PAINTINGS.entries()) {
    const { data: existing } = await query.graph({
      entity: "product",
      fields: ["id"],
      filters: { handle: painting.handle },
    })
    if (existing.length) {
      continue
    }

    const { result: files } = await uploadFilesWorkflow(container).run({
      input: { files: await paintingImages(painting, index) },
    })

    const {
      result: [inventoryItem],
    } = await createInventoryItemsWorkflow(container).run({
      input: {
        items: [
          {
            sku: painting.handle,
            title: painting.title,
            requires_shipping: true,
            location_levels: [{ location_id: atelier.id, stocked_quantity: painting.sold ? 0 : 1 }],
          },
        ],
      },
    })

    const frames = painting.framePrice === null ? FRAMES.slice(0, 1) : FRAMES
    const {
      result: [product],
    } = await createProductsWorkflow(container).run({
      input: {
        products: [
          {
            title: painting.title,
            handle: painting.handle,
            subtitle: painting.de.subtitle,
            description: DEMO_DESCRIPTION.de,
            material: painting.de.material,
            width: painting.size[0],
            height: painting.size[1],
            length: 3.8,
            status: ProductStatus.PUBLISHED,
            thumbnail: files[0].url,
            images: files.map((file) => ({ url: file.url })),
            collection_id: painting.featured ? featuredId : undefined,
            shipping_profile_id: shippingProfile.id,
            sales_channels: [{ id: salesChannelId }],
            metadata: { year: 2026 },
            options: [{ title: FRAME_OPTION.de, values: frames.map((frame) => frame.de) }],
            variants: frames.map((frame) => ({
              title: frame.de,
              sku: `${painting.handle}-${frame.key}`,
              options: { [FRAME_OPTION.de]: frame.de },
              manage_inventory: true,
              inventory_items: [{ inventory_item_id: inventoryItem.id, required_quantity: 1 }],
              prices: [
                {
                  currency_code: CURRENCY,
                  amount: painting.price + (frame.key === "none" ? 0 : (painting.framePrice ?? 0)),
                },
              ],
              metadata: { frame: frame.key, color: frame.color },
            })),
          },
        ],
      },
    })

    const {
      data: [created],
    } = await query.graph({
      entity: "product",
      fields: ["id", "options.id", "options.values.id", "options.values.value", "variants.id", "variants.title"],
      filters: { id: product.id },
    })
    const englishFrame = (german: string) => FRAMES.find((frame) => frame.de === german)!.en

    english("product", created.id, {
      title: painting.title,
      subtitle: painting.en.subtitle,
      description: DEMO_DESCRIPTION.en,
      material: painting.en.material,
    })
    for (const option of created.options) {
      english("product_option", option!.id, { title: FRAME_OPTION.en })
      for (const value of option!.values) {
        english("product_option_value", value!.id, { value: englishFrame(value!.value) })
      }
    }
    for (const variant of created.variants) {
      english("product_variant", variant!.id, { title: englishFrame(variant!.title!) })
    }
    logger.info(`Created ${painting.title}`)
  }

  if (translations.length) {
    await createTranslationsWorkflow(container).run({ input: { translations } })
  }
  logger.info("Demo paintings ready.")
}
