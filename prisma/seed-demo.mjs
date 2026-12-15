import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@prisma/client";

import { markets } from "../src/config/markets.ts";

if (process.env.NODE_ENV?.toLowerCase() === "production") {
  throw new Error("Demo seeding is disabled when NODE_ENV=production.");
}

if (process.env.BABYCOVE_DEMO_SEED !== "true") {
  throw new Error(
    'Demo seeding is opt-in. Set BABYCOVE_DEMO_SEED="true" to continue.',
  );
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be configured before running the demo seed.");
}

const demoBrand = "BabyCove Demo";

const categories = [
  {
    slug: "demo-baby-care",
    name: "Demo - Baby Care",
    description: "Demo category for baby care products.",
  },
  {
    slug: "demo-baby-bath-hygiene",
    name: "Demo - Baby Bath & Hygiene",
    description: "Demo subcategory for baby bathing and hygiene products.",
    parentSlug: "demo-baby-care",
  },
  {
    slug: "demo-baby-skin",
    name: "Demo - Baby Skin",
    description: "Demo subcategory for baby skincare products.",
    parentSlug: "demo-baby-care",
  },
  {
    slug: "demo-skincare",
    name: "Demo - Skincare",
    description: "Demo category for skincare products.",
  },
  {
    slug: "demo-face-care",
    name: "Demo - Face Care",
    description: "Demo subcategory for facial skincare products.",
    parentSlug: "demo-skincare",
  },
  {
    slug: "demo-cosmetics",
    name: "Demo - Cosmetics",
    description: "Demo category for cosmetics.",
  },
  {
    slug: "demo-lip-care",
    name: "Demo - Lip Care",
    description: "Demo subcategory for lip care products.",
    parentSlug: "demo-cosmetics",
  },
  {
    slug: "demo-maternity-care",
    name: "Demo - Maternity Care",
    description: "Demo category for maternity and postpartum essentials.",
  },
  {
    slug: "demo-maternity-essentials",
    name: "Demo - Maternity Essentials",
    description: "Demo subcategory for maternity and postpartum products.",
    parentSlug: "demo-maternity-care",
  },
];

const products = [
  {
    sku: "BC-DEMO-BABY-WASH",
    slug: "demo-gentle-baby-wash",
    name: "Demo - Gentle Baby Wash",
    categorySlug: "demo-baby-bath-hygiene",
    shortDescription: "A sample gentle wash for the demo catalogue.",
    description:
      "Demo-only catalogue item. This fictional product is included to test browsing, variants, market pricing, and stock display.",
    pricesMinor: {
      NP: { amountMinor: 48_000, saleAmountMinor: 44_000 },
      IN: { amountMinor: 32_000, saleAmountMinor: null },
    },
    variants: [
      {
        sku: "BC-DEMO-BW-250",
        name: "250 ml",
        attributes: { size: "250 ml" },
        inventoryByMarket: { NP: 28, IN: 34 },
      },
      {
        sku: "BC-DEMO-BW-500",
        name: "500 ml",
        attributes: { size: "500 ml" },
        inventoryByMarket: { NP: 16, IN: 20 },
      },
    ],
  },
  {
    sku: "BC-DEMO-BABY-LOTION",
    slug: "demo-baby-lotion",
    name: "Demo - Baby Lotion",
    categorySlug: "demo-baby-skin",
    shortDescription: "A sample lotion with two size options.",
    description:
      "Demo-only catalogue item. Use the size options to test variant selection and market-specific inventory.",
    pricesMinor: {
      NP: { amountMinor: 62_000, saleAmountMinor: null },
      IN: { amountMinor: 41_500, saleAmountMinor: 37_500 },
    },
    variants: [
      {
        sku: "BC-DEMO-LOTION-100",
        name: "100 ml",
        attributes: { size: "100 ml" },
        inventoryByMarket: { NP: 24, IN: 30 },
      },
      {
        sku: "BC-DEMO-LOTION-200",
        name: "200 ml",
        attributes: { size: "200 ml" },
        inventoryByMarket: { NP: 12, IN: 18 },
      },
    ],
  },
  {
    sku: "BC-DEMO-DIAPER-BALM",
    slug: "demo-diaper-balm",
    name: "Demo - Diaper Balm",
    categorySlug: "demo-baby-skin",
    shortDescription: "A sample baby-care balm.",
    description:
      "Demo-only fictional catalogue item for testing product details, pricing, and simple inventory.",
    pricesMinor: {
      NP: { amountMinor: 76_000, saleAmountMinor: 69_000 },
      IN: { amountMinor: 52_000, saleAmountMinor: null },
    },
    inventoryByMarket: { NP: 40, IN: 46 },
  },
  {
    sku: "BC-DEMO-FACE-CREAM",
    slug: "demo-daily-face-cream",
    name: "Demo - Daily Face Cream",
    categorySlug: "demo-face-care",
    shortDescription: "A sample everyday face cream.",
    description:
      "Demo-only fictional skincare item for testing category browsing and market pricing.",
    pricesMinor: {
      NP: { amountMinor: 118_000, saleAmountMinor: null },
      IN: { amountMinor: 79_900, saleAmountMinor: 72_000 },
    },
    inventoryByMarket: { NP: 22, IN: 27 },
  },
  {
    sku: "BC-DEMO-TINTED-LIP-BALM",
    slug: "demo-tinted-lip-balm",
    name: "Demo - Tinted Lip Balm",
    categorySlug: "demo-lip-care",
    shortDescription: "A sample tinted balm in two colour options.",
    description:
      "Demo-only fictional cosmetics item. The colour options exercise product variant selection.",
    pricesMinor: {
      NP: { amountMinor: 68_000, saleAmountMinor: null },
      IN: { amountMinor: 46_000, saleAmountMinor: null },
    },
    variants: [
      {
        sku: "BC-DEMO-LIP-ROSE",
        name: "Rose",
        attributes: { color: "Rose" },
        inventoryByMarket: { NP: 18, IN: 24 },
      },
      {
        sku: "BC-DEMO-LIP-BERRY",
        name: "Berry",
        attributes: { color: "Berry" },
        inventoryByMarket: { NP: 14, IN: 20 },
      },
    ],
  },
  {
    sku: "BC-DEMO-MATERNITY-BUTTER",
    slug: "demo-maternity-body-butter",
    name: "Demo - Maternity Body Butter",
    categorySlug: "demo-maternity-essentials",
    shortDescription: "A sample maternity body-care product.",
    description:
      "Demo-only fictional catalogue item for testing maternity category browsing and stock.",
    pricesMinor: {
      NP: { amountMinor: 148_000, saleAmountMinor: 135_000 },
      IN: { amountMinor: 99_000, saleAmountMinor: null },
    },
    inventoryByMarket: { NP: 15, IN: 19 },
  },
  {
    sku: "BC-DEMO-NURSING-PADS",
    slug: "demo-reusable-nursing-pads",
    name: "Demo - Reusable Nursing Pads",
    categorySlug: "demo-maternity-essentials",
    shortDescription: "A sample reusable nursing pad set.",
    description:
      "Demo-only fictional postpartum accessory with pack-size variants for shopping-flow testing.",
    pricesMinor: {
      NP: { amountMinor: 88_000, saleAmountMinor: null },
      IN: { amountMinor: 59_900, saleAmountMinor: 54_000 },
    },
    variants: [
      {
        sku: "BC-DEMO-NURSING-PADS-3",
        name: "Pack of 3 pairs",
        attributes: { packSize: "3 pairs" },
        inventoryByMarket: { NP: 20, IN: 26 },
      },
      {
        sku: "BC-DEMO-NURSING-PADS-6",
        name: "Pack of 6 pairs",
        attributes: { packSize: "6 pairs" },
        inventoryByMarket: { NP: 11, IN: 15 },
      },
    ],
  },
];

function assertDemoCategory(category, expected) {
  if (
    category.name !== expected.name ||
    category.description !== expected.description ||
    category.parentId !== expected.parentId ||
    !category.isActive
  ) {
    throw new Error(
      `The existing category "${expected.slug}" does not match the demo seed. It was left unchanged.`,
    );
  }
}

function assertDemoProduct(product, expected) {
  if (
    product.sku !== expected.sku ||
    product.slug !== expected.slug ||
    product.name !== expected.name ||
    product.brand !== demoBrand ||
    product.categoryId !== expected.categoryId ||
    product.status !== "ACTIVE"
  ) {
    throw new Error(
      `The existing product "${expected.sku}" does not match the demo seed. It was left unchanged.`,
    );
  }
}

function assertPrice(price, currency, productSku, marketCode) {
  if (
    price.currency !== currency ||
    price.amountMinor <= 0 ||
    (price.saleAmountMinor !== null &&
      (price.saleAmountMinor <= 0 ||
        price.saleAmountMinor >= price.amountMinor))
  ) {
    throw new Error(
      `The existing demo price for "${productSku}" in ${marketCode} is invalid. It was left unchanged.`,
    );
  }
}

async function upsertIfMissing(model, where, create) {
  const existing = await model.findUnique({ where });
  return existing ?? model.upsert({ where, create, update: {} });
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  const result = await prisma.$transaction(
    async (transaction) => {
      const marketConfigurations = Object.entries(markets);
      const databaseMarkets = await transaction.market.findMany({
        where: { code: { in: marketConfigurations.map(([code]) => code) } },
        select: { code: true, currency: true, isActive: true },
      });

      for (const [code, configuration] of marketConfigurations) {
        const databaseMarket = databaseMarkets.find(
          (market) => market.code === code,
        );

        if (
          !databaseMarket ||
          !databaseMarket.isActive ||
          databaseMarket.currency !== configuration.currency
        ) {
          throw new Error(
            `Market ${code} must exist, be active, and use ${configuration.currency} before demo seeding.`,
          );
        }
      }

      const categoryIds = new Map();

      for (const category of categories) {
        const parentId = category.parentSlug
          ? categoryIds.get(category.parentSlug)
          : null;

        if (category.parentSlug && !parentId) {
          throw new Error(
            `Parent category "${category.parentSlug}" must be seeded before "${category.slug}".`,
          );
        }

        const savedCategory = await upsertIfMissing(
          transaction.category,
          { slug: category.slug },
          {
            slug: category.slug,
            name: category.name,
            description: category.description,
            parentId,
          },
        );

        assertDemoCategory(savedCategory, { ...category, parentId });
        categoryIds.set(category.slug, savedCategory.id);
      }

      let seededProductCount = 0;

      for (const product of products) {
        const categoryId = categoryIds.get(product.categorySlug);

        if (!categoryId) {
          throw new Error(
            `Category "${product.categorySlug}" was not found for "${product.sku}".`,
          );
        }

        const savedProduct = await upsertIfMissing(
          transaction.product,
          { sku: product.sku },
          {
            sku: product.sku,
            slug: product.slug,
            name: product.name,
            shortDescription: product.shortDescription,
            description: product.description,
            brand: demoBrand,
            status: "ACTIVE",
            categoryId,
          },
        );

        assertDemoProduct(savedProduct, { ...product, categoryId });

        for (const [marketCode, configuration] of marketConfigurations) {
          const marketPrice = product.pricesMinor[marketCode];

          if (!marketPrice) {
            throw new Error(
              `No explicit demo price is defined for "${product.sku}" in ${marketCode}.`,
            );
          }

          const savedPrice = await upsertIfMissing(
            transaction.marketPrice,
            {
              productId_marketCode: {
                productId: savedProduct.id,
                marketCode,
              },
            },
            {
              productId: savedProduct.id,
              marketCode,
              amountMinor: marketPrice.amountMinor,
              saleAmountMinor: marketPrice.saleAmountMinor,
              currency: configuration.currency,
            },
          );

          assertPrice(
            savedPrice,
            configuration.currency,
            product.sku,
            marketCode,
          );
        }

        if (product.variants) {
          for (const variant of product.variants) {
            const savedVariant = await upsertIfMissing(
              transaction.productVariant,
              { sku: variant.sku },
              {
                productId: savedProduct.id,
                sku: variant.sku,
                name: variant.name,
                attributes: variant.attributes,
                isActive: true,
              },
            );

            if (
              savedVariant.productId !== savedProduct.id ||
              savedVariant.sku !== variant.sku ||
              savedVariant.name !== variant.name ||
              JSON.stringify(savedVariant.attributes) !==
                JSON.stringify(variant.attributes) ||
              !savedVariant.isActive
            ) {
              throw new Error(
                `The existing variant "${variant.sku}" does not match the demo seed. It was left unchanged.`,
              );
            }

            for (const [marketCode] of marketConfigurations) {
              await ensureInventory(
                transaction,
                savedProduct.id,
                savedVariant.id,
                marketCode,
                variant.inventoryByMarket[marketCode],
              );
            }
          }
        } else {
          for (const [marketCode] of marketConfigurations) {
            await ensureInventory(
              transaction,
              savedProduct.id,
              null,
              marketCode,
              product.inventoryByMarket[marketCode],
            );
          }
        }

        seededProductCount += 1;
      }

      return { categoryCount: categories.length, productCount: seededProductCount };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  console.log(
    `Demo seed complete: ${result.categoryCount} demo categories and ${result.productCount} demo products are available.`,
  );
} finally {
  await prisma.$disconnect();
}

async function ensureInventory(
  transaction,
  productId,
  variantId,
  marketCode,
  quantity,
) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error(
      `A positive integer demo quantity is required for market ${marketCode}.`,
    );
  }

  const existingInventory = await transaction.inventory.findFirst({
    where: { productId, variantId, marketCode },
    select: { id: true },
  });

  if (!existingInventory) {
    // Inventory has no composite unique key in the schema, so check before insert.
    await transaction.inventory.create({
      data: {
        productId,
        variantId,
        marketCode,
        quantity,
        lowStockThreshold: 5,
      },
    });
  }
}
