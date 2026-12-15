export type MarketPriceValue = {
  amountMinor: number;
  saleAmountMinor: number | null;
  currency: string;
};

export function getEffectivePriceMinor(
  price: MarketPriceValue,
  expectedCurrency: string,
) {
  if (price.currency !== expectedCurrency) {
    throw new Error("Price currency does not match the selected market.");
  }

  if (!Number.isSafeInteger(price.amountMinor) || price.amountMinor <= 0) {
    throw new Error("The product has an invalid regular price.");
  }

  if (
    price.saleAmountMinor !== null &&
    (!Number.isSafeInteger(price.saleAmountMinor) ||
      price.saleAmountMinor <= 0 ||
      price.saleAmountMinor >= price.amountMinor)
  ) {
    throw new Error("The product has an invalid sale price.");
  }

  return price.saleAmountMinor ?? price.amountMinor;
}

export function getAvailableQuantity(quantity: number, reservedQuantity: number) {
  if (
    !Number.isSafeInteger(quantity) ||
    !Number.isSafeInteger(reservedQuantity) ||
    quantity < 0 ||
    reservedQuantity < 0 ||
    reservedQuantity > quantity
  ) {
    throw new Error("The product inventory is invalid.");
  }

  return quantity - reservedQuantity;
}

export function getVariantSelectionError({
  hasVariants,
  activeVariantIds,
  selectedVariantId,
}: {
  hasVariants: boolean;
  activeVariantIds: readonly string[];
  selectedVariantId: string | null;
}) {
  if (!hasVariants) {
    return selectedVariantId === null ? null : "invalid-variant";
  }

  if (selectedVariantId === null) {
    return "variant-required";
  }

  return activeVariantIds.includes(selectedVariantId)
    ? null
    : "invalid-variant";
}

export function canSetCartQuantity(
  requestedQuantity: number,
  availableQuantity: number,
) {
  return (
    Number.isSafeInteger(requestedQuantity) &&
    requestedQuantity >= 1 &&
    requestedQuantity <= 999 &&
    Number.isSafeInteger(availableQuantity) &&
    availableQuantity >= 0 &&
    requestedQuantity <= availableQuantity
  );
}

export function calculateLineSubtotal(unitPriceMinor: number, quantity: number) {
  const subtotal = unitPriceMinor * quantity;

  if (
    !Number.isSafeInteger(unitPriceMinor) ||
    unitPriceMinor <= 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    !Number.isSafeInteger(subtotal)
  ) {
    throw new Error("The cart line total is invalid.");
  }

  return subtotal;
}
