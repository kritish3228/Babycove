ALTER TABLE "Category"
ADD COLUMN "description" TEXT,
ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX "Category_isActive_parentId_idx" ON "Category"("isActive", "parentId");

ALTER TABLE "Product"
ADD COLUMN "sku" TEXT,
ADD COLUMN "shortDescription" TEXT,
ADD COLUMN "brand" TEXT;

UPDATE "Product"
SET "sku" = 'BC-' || "id"
WHERE "sku" IS NULL;

ALTER TABLE "Product"
ALTER COLUMN "sku" SET NOT NULL;

CREATE UNIQUE INDEX "Product_sku_key" ON "Product"("sku");
CREATE INDEX "Product_name_idx" ON "Product"("name");
CREATE INDEX "Product_createdAt_idx" ON "Product"("createdAt");

CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "storageKey" TEXT,
    "altText" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProductImage_sortOrder_check" CHECK ("sortOrder" >= 0)
);

CREATE UNIQUE INDEX "ProductImage_productId_sortOrder_key"
ON "ProductImage"("productId", "sortOrder");
CREATE INDEX "ProductImage_productId_isPrimary_idx"
ON "ProductImage"("productId", "isPrimary");
CREATE UNIQUE INDEX "ProductImage_one_primary_per_product_key"
ON "ProductImage"("productId")
WHERE "isPrimary" = true;

CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "attributes" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProductVariant_attributes_object_check"
    CHECK (jsonb_typeof("attributes") = 'object')
);

CREATE UNIQUE INDEX "ProductVariant_sku_key" ON "ProductVariant"("sku");
CREATE UNIQUE INDEX "ProductVariant_id_productId_key"
ON "ProductVariant"("id", "productId");
CREATE INDEX "ProductVariant_productId_isActive_idx"
ON "ProductVariant"("productId", "isActive");

ALTER TABLE "MarketPrice"
ADD COLUMN "saleAmountMinor" INTEGER,
ADD CONSTRAINT "MarketPrice_price_check"
CHECK ("saleAmountMinor" IS NULL OR ("saleAmountMinor" >= 0 AND "saleAmountMinor" < "amountMinor"));

ALTER TABLE "Inventory"
ADD COLUMN "variantId" TEXT,
ADD COLUMN "reservedQuantity" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lowStockThreshold" INTEGER NOT NULL DEFAULT 5,
ADD CONSTRAINT "Inventory_quantity_check"
CHECK ("quantity" >= 0 AND "reservedQuantity" >= 0 AND "reservedQuantity" <= "quantity" AND "lowStockThreshold" >= 0);

DROP INDEX "Inventory_productId_marketCode_key";

CREATE UNIQUE INDEX "Inventory_product_base_market_key"
ON "Inventory"("productId", "marketCode")
WHERE "variantId" IS NULL;
CREATE UNIQUE INDEX "Inventory_variant_market_key"
ON "Inventory"("variantId", "marketCode")
WHERE "variantId" IS NOT NULL;
CREATE INDEX "Inventory_productId_marketCode_idx"
ON "Inventory"("productId", "marketCode");
CREATE INDEX "Inventory_variantId_marketCode_idx"
ON "Inventory"("variantId", "marketCode");

CREATE TABLE "InventoryAdjustment" (
    "id" TEXT NOT NULL,
    "inventoryId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "previousQuantity" INTEGER NOT NULL,
    "newQuantity" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "InventoryAdjustment_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "InventoryAdjustment_quantities_check"
    CHECK ("previousQuantity" >= 0 AND "newQuantity" >= 0),
    CONSTRAINT "InventoryAdjustment_reason_check"
    CHECK (length(trim("reason")) > 0)
);

CREATE INDEX "InventoryAdjustment_inventoryId_createdAt_idx"
ON "InventoryAdjustment"("inventoryId", "createdAt");
CREATE INDEX "InventoryAdjustment_adminId_createdAt_idx"
ON "InventoryAdjustment"("adminId", "createdAt");

ALTER TABLE "ProductImage"
ADD CONSTRAINT "ProductImage_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProductVariant"
ADD CONSTRAINT "ProductVariant_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Inventory"
ADD CONSTRAINT "Inventory_variantId_productId_fkey"
FOREIGN KEY ("variantId", "productId")
REFERENCES "ProductVariant"("id", "productId")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InventoryAdjustment"
ADD CONSTRAINT "InventoryAdjustment_inventoryId_fkey"
FOREIGN KEY ("inventoryId") REFERENCES "Inventory"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InventoryAdjustment"
ADD CONSTRAINT "InventoryAdjustment_adminId_fkey"
FOREIGN KEY ("adminId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
