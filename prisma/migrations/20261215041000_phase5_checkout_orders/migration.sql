-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH_ON_DELIVERY');

-- CreateEnum
CREATE TYPE "InventoryAdjustmentType" AS ENUM ('STOCK_ADJUSTMENT', 'RESERVATION', 'RELEASE', 'FULFILLMENT');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OrderStatus" ADD VALUE 'PROCESSING';
ALTER TYPE "OrderStatus" ADD VALUE 'SHIPPED';
ALTER TYPE "OrderStatus" ADD VALUE 'DELIVERED';

-- AlterTable
ALTER TABLE "Address" ADD COLUMN     "deliveryInstructions" TEXT,
ADD COLUMN     "district" TEXT,
ADD COLUMN     "municipality" TEXT,
ADD COLUMN     "wardNumber" TEXT;

-- AlterTable
ALTER TABLE "InventoryAdjustment" ADD COLUMN     "actorUserId" TEXT,
ADD COLUMN     "newReservedQuantity" INTEGER,
ADD COLUMN     "orderId" TEXT,
ADD COLUMN     "previousReservedQuantity" INTEGER,
ADD COLUMN     "type" "InventoryAdjustmentType" NOT NULL DEFAULT 'STOCK_ADJUSTMENT',
ALTER COLUMN "adminId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "deliveryCity" TEXT,
ADD COLUMN     "deliveryCountryCode" CHAR(2),
ADD COLUMN     "deliveryDistrict" TEXT,
ADD COLUMN     "deliveryInstructions" TEXT,
ADD COLUMN     "deliveryLocality" TEXT,
ADD COLUMN     "deliveryMunicipality" TEXT,
ADD COLUMN     "deliveryPhone" TEXT,
ADD COLUMN     "deliveryPostalCode" TEXT,
ADD COLUMN     "deliveryRecipientName" TEXT,
ADD COLUMN     "deliveryRegion" TEXT,
ADD COLUMN     "deliveryStreetAddress" TEXT,
ADD COLUMN     "deliveryWardNumber" TEXT,
ADD COLUMN     "discountAmountMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "paymentMethod" "PaymentMethod",
ADD COLUMN     "shippingAmountMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "shippingZoneCode" TEXT,
ADD COLUMN     "shippingZoneName" TEXT,
ADD COLUMN     "subtotalAmountMinor" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "discountAmountMinor" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "productSku" TEXT,
ADD COLUMN     "regularUnitPriceMinor" INTEGER,
ADD COLUMN     "variantAttributes" JSONB,
ADD COLUMN     "variantId" TEXT,
ADD COLUMN     "variantName" TEXT,
ADD COLUMN     "variantSku" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "collectedAt" TIMESTAMP(3),
ADD COLUMN     "collectedByUserId" TEXT;

-- CreateTable
CREATE TABLE "ShippingZone" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "marketCode" CHAR(2) NOT NULL,
    "currency" "Currency" NOT NULL,
    "region" TEXT NOT NULL,
    "district" TEXT,
    "municipality" TEXT,
    "feeAmountMinor" INTEGER,
    "isAvailable" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShippingZone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderStatusHistory" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "changedByUserId" TEXT NOT NULL,
    "fromStatus" "OrderStatus",
    "toStatus" "OrderStatus" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShippingZone_slug_key" ON "ShippingZone"("slug");

-- CreateIndex
CREATE INDEX "ShippingZone_marketCode_region_district_municipality_idx" ON "ShippingZone"("marketCode", "region", "district", "municipality");

-- CreateIndex
CREATE INDEX "ShippingZone_marketCode_isAvailable_idx" ON "ShippingZone"("marketCode", "isAvailable");

-- CreateIndex
CREATE INDEX "OrderStatusHistory_orderId_createdAt_idx" ON "OrderStatusHistory"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "OrderStatusHistory_changedByUserId_createdAt_idx" ON "OrderStatusHistory"("changedByUserId", "createdAt");

-- CreateIndex
CREATE INDEX "InventoryAdjustment_orderId_createdAt_idx" ON "InventoryAdjustment"("orderId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "InventoryAdjustment_orderId_inventoryId_type_key" ON "InventoryAdjustment"("orderId", "inventoryId", "type");

-- CreateIndex
CREATE INDEX "Order_paymentMethod_status_createdAt_idx" ON "Order"("paymentMethod", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Order_userId_idempotencyKey_key" ON "Order"("userId", "idempotencyKey");

-- AddForeignKey
ALTER TABLE "ShippingZone" ADD CONSTRAINT "ShippingZone_marketCode_fkey" FOREIGN KEY ("marketCode") REFERENCES "Market"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryAdjustment" ADD CONSTRAINT "InventoryAdjustment_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryAdjustment" ADD CONSTRAINT "InventoryAdjustment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_collectedByUserId_fkey" FOREIGN KEY ("collectedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderStatusHistory" ADD CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderStatusHistory" ADD CONSTRAINT "OrderStatusHistory_changedByUserId_fkey" FOREIGN KEY ("changedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ShippingZone"
ADD CONSTRAINT "ShippingZone_fee_configuration_check"
CHECK ("feeAmountMinor" IS NULL OR "feeAmountMinor" >= 0),
ADD CONSTRAINT "ShippingZone_available_fee_check"
CHECK (NOT "isAvailable" OR "feeAmountMinor" IS NOT NULL),
ADD CONSTRAINT "ShippingZone_market_currency_check"
CHECK (
    ("marketCode" = 'NP' AND "currency" = 'NPR')
    OR ("marketCode" = 'IN' AND "currency" = 'INR')
);

ALTER TABLE "Order"
ADD CONSTRAINT "Order_amounts_check"
CHECK (
    "subtotalAmountMinor" >= 0
    AND "discountAmountMinor" >= 0
    AND "discountAmountMinor" <= "subtotalAmountMinor"
    AND "shippingAmountMinor" >= 0
    AND "totalAmountMinor" >= 0
),
ADD CONSTRAINT "Order_total_snapshot_check"
CHECK (
    "idempotencyKey" IS NULL
    OR "totalAmountMinor"::BIGINT =
       "subtotalAmountMinor"::BIGINT - "discountAmountMinor"::BIGINT
       + "shippingAmountMinor"::BIGINT
),
ADD CONSTRAINT "Order_checkout_fields_check"
CHECK (
    ("idempotencyKey" IS NULL AND "paymentMethod" IS NULL)
    OR ("idempotencyKey" IS NOT NULL AND "paymentMethod" IS NOT NULL)
),
ADD CONSTRAINT "Order_delivery_snapshot_check"
CHECK (
    "idempotencyKey" IS NULL
    OR (
        "deliveryRecipientName" IS NOT NULL
        AND "deliveryPhone" IS NOT NULL
        AND "deliveryCountryCode" IS NOT NULL
        AND "deliveryRegion" IS NOT NULL
        AND "deliveryStreetAddress" IS NOT NULL
        AND "shippingZoneCode" IS NOT NULL
        AND "shippingZoneName" IS NOT NULL
        AND (
            "marketCode" <> 'NP'
            OR (
                "deliveryDistrict" IS NOT NULL
                AND "deliveryMunicipality" IS NOT NULL
                AND "deliveryWardNumber" IS NOT NULL
            )
        )
    )
);

ALTER TABLE "OrderItem"
ADD CONSTRAINT "OrderItem_amounts_check"
CHECK (
    "quantity" > 0
    AND "unitPriceMinor" >= 0
    AND "discountAmountMinor" >= 0
    AND "lineTotalMinor" >= 0
),
ADD CONSTRAINT "OrderItem_price_snapshot_check"
CHECK (
    "regularUnitPriceMinor" IS NULL
    OR (
        "regularUnitPriceMinor" >= "unitPriceMinor"
        AND "discountAmountMinor"::BIGINT =
            ("regularUnitPriceMinor"::BIGINT - "unitPriceMinor"::BIGINT)
            * "quantity"::BIGINT
        AND "lineTotalMinor"::BIGINT =
            "unitPriceMinor"::BIGINT * "quantity"::BIGINT
    )
);

ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_amount_check"
CHECK ("amountMinor" >= 0),
ADD CONSTRAINT "Payment_collection_snapshot_check"
CHECK (
    ("collectedAt" IS NULL AND "collectedByUserId" IS NULL)
    OR (
        "collectedAt" IS NOT NULL
        AND "collectedByUserId" IS NOT NULL
        AND "provider" = 'CASH_ON_DELIVERY'
        AND "status" = 'SUCCEEDED'
    )
);

ALTER TABLE "InventoryAdjustment"
ADD CONSTRAINT "InventoryAdjustment_actor_check"
CHECK ("adminId" IS NOT NULL OR "actorUserId" IS NOT NULL),
ADD CONSTRAINT "InventoryAdjustment_reserved_quantities_check"
CHECK (
    ("previousReservedQuantity" IS NULL OR "previousReservedQuantity" >= 0)
    AND ("newReservedQuantity" IS NULL OR "newReservedQuantity" >= 0)
),
ADD CONSTRAINT "InventoryAdjustment_order_event_check"
CHECK (
    "type" = 'STOCK_ADJUSTMENT'
    OR (
        "orderId" IS NOT NULL
        AND "actorUserId" IS NOT NULL
        AND "previousReservedQuantity" IS NOT NULL
        AND "newReservedQuantity" IS NOT NULL
    )
),
ADD CONSTRAINT "InventoryAdjustment_reservation_event_check"
CHECK (
    "type" <> 'RESERVATION'
    OR (
        "newQuantity" = "previousQuantity"
        AND "newReservedQuantity" > "previousReservedQuantity"
    )
),
ADD CONSTRAINT "InventoryAdjustment_release_event_check"
CHECK (
    "type" <> 'RELEASE'
    OR (
        "newQuantity" = "previousQuantity"
        AND "newReservedQuantity" < "previousReservedQuantity"
    )
),
ADD CONSTRAINT "InventoryAdjustment_fulfillment_event_check"
CHECK (
    "type" <> 'FULFILLMENT'
    OR (
        "newQuantity" < "previousQuantity"
        AND "newReservedQuantity" < "previousReservedQuantity"
        AND "previousQuantity"::BIGINT - "newQuantity"::BIGINT =
            "previousReservedQuantity"::BIGINT - "newReservedQuantity"::BIGINT
    )
);

ALTER TABLE "OrderStatusHistory"
ADD CONSTRAINT "OrderStatusHistory_initial_status_check"
CHECK ("fromStatus" IS NOT NULL OR "toStatus" = 'PENDING');
