import type { MedusaContainer } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  createTranslationsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows";
import {
  BANK_TRANSFER_PROVIDER,
  COUNTRIES,
  CURRENCY,
  LOCALES,
  PAYPAL_PROVIDER,
  SHIPPING_PRICE,
  STRIPE_PROVIDER,
} from "../lib/shop";

/**
 * Runs once with `medusa db:migrate` on an empty database: the store in Swiss francs, the Switzerland region,
 * German and English as store languages, the atelier as stock location and insured shipping.
 * Products are not created here; demo paintings come from `npm run seed:demo`.
 */
export default async function initialDataSeed({
  container,
}: {
  container: MedusaContainer;
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const fulfillmentService = container.resolve(Modules.FULFILLMENT);
  const paymentService = container.resolve(Modules.PAYMENT);

  // Already set up: the compiled server (.medusa/server) records this script as initial-data-seed.js, the
  // development server as .ts, so Medusa may offer it a second time. Never seed a shop twice.
  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id"],
    filters: { currency_code: CURRENCY },
  });
  if (regions.length > 0) {
    logger.info(
      "Initial data already exists (a region in CHF), nothing to seed.",
    );
    return;
  }

  // Medusa may already have created a default store and sales channel on its first start; they are reused.
  const {
    data: [existingStore],
  } = await query.graph({
    entity: "store",
    fields: ["id", "default_sales_channel_id"],
  });
  let salesChannelId: string | undefined =
    existingStore?.default_sales_channel_id ?? undefined;
  if (!salesChannelId) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: {
        salesChannelsData: [
          { name: "Webshop", description: "balassaedinaarts storefront" },
        ],
      },
    });
    salesChannelId = result[0].id;
  }

  const {
    result: [publishableKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [{ title: "Storefront", type: "publishable", created_by: "" }],
    },
  });
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: publishableKey.id, add: [salesChannelId] },
  });

  // Prices are entered as final prices (tax included).
  const storeSettings = {
    name: "Balassa Edina Arts",
    supported_currencies: [
      { currency_code: CURRENCY, is_default: true, is_tax_inclusive: true },
    ],
    supported_locales: [
      { locale_code: LOCALES.german },
      { locale_code: LOCALES.english },
    ],
    default_sales_channel_id: salesChannelId,
  };
  if (existingStore) {
    await updateStoresWorkflow(container).run({
      input: { selector: { id: existingStore.id }, update: storeSettings },
    });
  } else {
    await createStoresWorkflow(container).run({
      input: { stores: [storeSettings] },
    });
  }

  // Only the payment providers whose keys are configured exist; the others can be enabled later in the admin.
  const available = new Set(
    (await paymentService.listPaymentProviders({})).map(
      (provider) => provider.id,
    ),
  );
  const providers = [
    BANK_TRANSFER_PROVIDER,
    STRIPE_PROVIDER,
    PAYPAL_PROVIDER,
  ].filter((id) => available.has(id));

  const {
    result: [region],
  } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "Schweiz",
          currency_code: CURRENCY,
          countries: COUNTRIES,
          payment_providers: providers,
          is_tax_inclusive: true,
          automatic_taxes: true,
        },
      ],
    },
  });

  // No default tax rate: small businesses below the Swiss VAT threshold do not charge VAT.
  // Once registered for VAT, set the 8.1 % rate in Settings → Tax Regions.
  await createTaxRegionsWorkflow(container).run({
    input: COUNTRIES.map((country_code) => ({
      country_code,
      provider_id: "tp_system",
    })),
  });

  const {
    result: [atelier],
  } = await createStockLocationsWorkflow(container).run({
    input: {
      locations: [
        {
          name: "Atelier",
          address: { city: "", country_code: "CH", address_1: "" },
        },
      ],
    },
  });
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: atelier.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  });

  // Medusa's core migrations create a default shipping profile; it is created here when it is missing.
  const { data: profiles } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  });
  const shippingProfile =
    profiles[0] ??
    (
      await createShippingProfilesWorkflow(container).run({
        input: {
          data: [{ name: "Default Shipping Profile", type: "default" }],
        },
      })
    ).result[0];

  const fulfillmentSet = await fulfillmentService.createFulfillmentSets({
    name: "Versand ab Atelier",
    type: "shipping",
    service_zones: [
      {
        name: "Schweiz und Liechtenstein",
        geo_zones: COUNTRIES.map((country_code) => ({
          type: "country" as const,
          country_code,
        })),
      },
    ],
  });
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: atelier.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  });

  const {
    result: [shippingOption],
  } = await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Versicherter Versand",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Versicherter Versand",
          description: "Gut verpackt und versichert, 3–5 Werktage",
          code: "insured",
        },
        prices: [
          { currency_code: CURRENCY, amount: SHIPPING_PRICE },
          { region_id: region.id, amount: SHIPPING_PRICE },
        ],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  });

  const {
    data: [optionWithType],
  } = await query.graph({
    entity: "shipping_option",
    fields: ["type.id"],
    filters: { id: shippingOption.id },
  });
  await createTranslationsWorkflow(container).run({
    input: {
      translations: [
        {
          reference: "shipping_option",
          reference_id: shippingOption.id,
          locale_code: LOCALES.english,
          translations: { name: "Insured shipping" },
        },
        {
          reference: "shipping_option_type",
          reference_id: optionWithType.type.id,
          locale_code: LOCALES.english,
          translations: {
            label: "Insured shipping",
            description: "Carefully packed and insured, 3–5 working days",
          },
        },
      ],
    },
  });

  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: atelier.id, add: [salesChannelId] },
  });

  logger.info(
    `Store ready. Publishable API key for the storefront: ${publishableKey.token}`,
  );
}
