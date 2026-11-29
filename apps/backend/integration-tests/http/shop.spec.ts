import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import initialDataSeed from "../../src/migration-scripts/initial-data-seed"
import seedPaintings from "../../src/scripts/seed-paintings"

jest.setTimeout(240 * 1000)

type Headers = { headers: Record<string, string> }

medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    let store: Headers
    let regionId: string

    // The test runner empties the database after every test, so each test seeds what it needs.
    beforeEach(async () => {
      const container = getContainer()
      await initialDataSeed({ container })

      const query = container.resolve(ContainerRegistrationKeys.QUERY)
      const {
        data: [key],
      } = await query.graph({ entity: "api_key", fields: ["token"], filters: { type: "publishable" } })
      store = { headers: { "x-publishable-api-key": key.token } }
      const { data: regions } = await api.get("/store/regions", store)
      regionId = regions.regions[0].id
    })

    const seedDemo = () => seedPaintings({ container: getContainer(), args: [] })

    const painting = async (handle: string, locale?: string) => {
      const { data } = await api.get(
        `/store/products?handle=${handle}&region_id=${regionId}&fields=*variants,%2Bvariants.inventory_quantity,%2Bvariants.metadata,*variants.calculated_price,*options.values`,
        { headers: { ...store.headers, ...(locale ? { "x-medusa-locale": locale } : {}) } }
      )
      return data.products[0]
    }

    /** A guest checkout with bank transfer (Medusa's manual payment provider). */
    const buy = async (variantId: string) => {
      const { data: created } = await api.post("/store/carts", { region_id: regionId }, store)
      const cartId = created.cart.id
      await api.post(`/store/carts/${cartId}/line-items`, { variant_id: variantId, quantity: 1 }, store)
      await api.post(
        `/store/carts/${cartId}`,
        {
          email: "anna@example.ch",
          shipping_address: {
            first_name: "Anna",
            last_name: "Muster",
            address_1: "Bahnhofstrasse 1",
            city: "Zürich",
            postal_code: "8001",
            country_code: "ch",
          },
        },
        store
      )
      const { data: options } = await api.get(`/store/shipping-options?cart_id=${cartId}`, store)
      await api.post(`/store/carts/${cartId}/shipping-methods`, { option_id: options.shipping_options[0].id }, store)
      const { data: collection } = await api.post("/store/payment-collections", { cart_id: cartId }, store)
      await api.post(
        `/store/payment-collections/${collection.payment_collection.id}/payment-sessions`,
        { provider_id: "pp_system_default" },
        store
      )
      const { data } = await api.post(`/store/carts/${cartId}/complete`, {}, store)
      return data
    }

    describe("store setup", () => {
      it("sells in Swiss francs to Switzerland and Liechtenstein", async () => {
        const { data } = await api.get("/store/regions", store)
        expect(data.regions).toHaveLength(1)
        expect(data.regions[0].currency_code).toBe("chf")
        expect(data.regions[0].countries.map((country: { iso_2: string }) => country.iso_2).sort()).toEqual(["ch", "li"])
      })

      it("offers insured shipping for CHF 25, named in the cart's language", async () => {
        const { data: created } = await api.post(
          "/store/carts",
          { region_id: regionId, locale: "en-GB", shipping_address: { country_code: "ch" } },
          store
        )
        const { data } = await api.get(`/store/shipping-options?cart_id=${created.cart.id}`, {
          headers: { ...store.headers, "x-medusa-locale": "en-GB" },
        })
        expect(data.shipping_options).toHaveLength(1)
        expect(data.shipping_options[0]).toMatchObject({ name: "Insured shipping", amount: 25 })
      })
    })

    it("demo paintings: one variant per frame in CHF, German base content with English translations, idempotent", async () => {
      await seedDemo()
      const { data } = await api.get("/store/products?limit=50", store)
      expect(data.products).toHaveLength(6)

      const dawn = await painting("golden-dawn")
      const prices = Object.fromEntries(
        dawn.variants.map((variant: { metadata: { frame: string }; calculated_price: { calculated_amount: number } }) => [
          variant.metadata.frame,
          variant.calculated_price.calculated_amount,
        ])
      )
      expect(prices).toEqual({ none: 480, black: 540, white: 540, oak: 540 })

      // A painting without a frame option has a single variant.
      const lavender = await painting("lavender-dream")
      expect(lavender.variants.map((variant: { metadata: { frame: string } }) => variant.metadata.frame)).toEqual(["none"])

      const english = await painting("golden-dawn", "en-GB")
      expect(dawn.material).toBe("Acryl, Strukturpaste, Blattgold auf Leinwand")
      expect(english.material).toBe("Acrylic, texture paste, gold leaf on canvas")
      expect(dawn.options[0].title).toBe("Rahmen")
      expect(english.options[0].title).toBe("Frame")
      expect(english.variants.map((variant: { title: string }) => variant.title).sort()).toEqual([
        "Black",
        "Natural oak",
        "White",
        "Without frame",
      ])

      // The sold painting has no stock.
      const sold = await painting("midnight-gold")
      expect(sold.variants.every((variant: { inventory_quantity: number }) => variant.inventory_quantity === 0)).toBe(true)

      // Running the seed again creates nothing twice.
      await seedDemo()
      const { data: again } = await api.get("/store/products?limit=50", store)
      expect(again.products).toHaveLength(6)
    })

    it("buying: the order is placed, and the painting cannot be bought again in any frame", async () => {
      await seedDemo()
      const rose = await painting("rose-garden")
      const frame = (key: string) => rose.variants.find((variant: { metadata: { frame: string } }) => variant.metadata.frame === key)

      const result = await buy(frame("black").id)
      expect(result.type).toBe("order")
      expect(result.order.total).toBe(305 + 25)

      const after = await painting("rose-garden")
      expect(after.variants.every((variant: { inventory_quantity: number }) => variant.inventory_quantity === 0)).toBe(true)
      await expect(buy(frame("oak").id)).rejects.toMatchObject({ response: { status: 400 } })
    })

    describe("contact form", () => {
      it("stores a valid message", async () => {
        const { status, data } = await api.post(
          "/store/contact-messages",
          { name: "Anna", email: "anna@example.ch", subject: "Commission", body: "A large blue painting, please." },
          store
        )
        expect(status).toBe(201)
        const query = getContainer().resolve(ContainerRegistrationKeys.QUERY)
        const {
          data: [message],
        } = await query.graph({ entity: "contact_message", fields: ["*"], filters: { id: data.id } })
        expect(message).toMatchObject({ name: "Anna", subject: "Commission", is_read: false, locale: "de-CH" })
      })

      it.each([
        ["an invalid e-mail", { name: "Anna", email: "nope", body: "Hello there" }],
        ["a missing message", { name: "Anna", email: "anna@example.ch", body: "" }],
      ])("rejects %s", async (_name, body) => {
        await expect(api.post("/store/contact-messages", body, store)).rejects.toMatchObject({
          response: { status: 400 },
        })
      })

      it("needs the publishable key", async () => {
        await expect(
          api.post("/store/contact-messages", { name: "Anna", email: "anna@example.ch", body: "Hello there" })
        ).rejects.toMatchObject({ response: { status: 400 } })
      })
    })
  },
})
