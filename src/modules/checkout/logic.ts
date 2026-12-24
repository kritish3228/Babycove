const MAX_MINOR_UNITS = 2_147_483_647;

export function resolveCheckoutAddressSelection<T extends { id: string }>(
  addresses: readonly T[],
  selectedAddressId: string | null,
  hasExplicitSelection: boolean,
) {
  if (hasExplicitSelection) {
    return (
      addresses.find((address) => address.id === selectedAddressId) ?? null
    );
  }

  return addresses.length === 1 ? addresses[0] : null;
}

export class CheckoutCalculationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckoutCalculationError";
  }
}

export type CheckoutLine = {
  regularUnitPriceMinor: number;
  unitPriceMinor: number;
  quantity: number;
};

export function calculateCheckoutTotals(
  lines: readonly CheckoutLine[],
  shippingAmountMinor: number,
) {
  if (
    !Number.isSafeInteger(shippingAmountMinor) ||
    shippingAmountMinor < 0 ||
    shippingAmountMinor > MAX_MINOR_UNITS
  ) {
    throw new CheckoutCalculationError("The delivery fee is invalid.");
  }

  const subtotalAmountMinor = lines.reduce((subtotal, line) => {
    if (
      !Number.isSafeInteger(line.regularUnitPriceMinor) ||
      line.regularUnitPriceMinor <= 0 ||
      !Number.isSafeInteger(line.unitPriceMinor) ||
      line.unitPriceMinor <= 0 ||
      line.unitPriceMinor > line.regularUnitPriceMinor ||
      !Number.isSafeInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 999
    ) {
      throw new CheckoutCalculationError("A checkout line is invalid.");
    }

    return subtotal + line.regularUnitPriceMinor * line.quantity;
  }, 0);

  const discountAmountMinor = lines.reduce(
    (discount, line) =>
      discount +
      (line.regularUnitPriceMinor - line.unitPriceMinor) * line.quantity,
    0,
  );
  const totalAmountMinor =
    subtotalAmountMinor - discountAmountMinor + shippingAmountMinor;

  if (
    !Number.isSafeInteger(subtotalAmountMinor) ||
    !Number.isSafeInteger(discountAmountMinor) ||
    !Number.isSafeInteger(totalAmountMinor) ||
    subtotalAmountMinor > MAX_MINOR_UNITS ||
    discountAmountMinor > MAX_MINOR_UNITS ||
    totalAmountMinor > MAX_MINOR_UNITS
  ) {
    throw new CheckoutCalculationError(
      "The checkout total exceeds the supported amount.",
    );
  }

  return {
    subtotalAmountMinor,
    discountAmountMinor,
    shippingAmountMinor,
    totalAmountMinor,
  };
}

export function getReservedQuantityAfterChange(
  quantity: number,
  reservedQuantity: number,
  requestedQuantity: number,
  change: "reserve" | "release",
) {
  if (
    !Number.isSafeInteger(quantity) ||
    !Number.isSafeInteger(reservedQuantity) ||
    !Number.isSafeInteger(requestedQuantity) ||
    quantity < 0 ||
    reservedQuantity < 0 ||
    reservedQuantity > quantity ||
    requestedQuantity < 1
  ) {
    return null;
  }

  const nextReservedQuantity =
    change === "reserve"
      ? reservedQuantity + requestedQuantity
      : reservedQuantity - requestedQuantity;

  if (
    nextReservedQuantity < 0 ||
    nextReservedQuantity > quantity ||
    nextReservedQuantity > MAX_MINOR_UNITS
  ) {
    return null;
  }

  return nextReservedQuantity;
}

export function getInventoryAfterFulfillment(
  quantity: number,
  reservedQuantity: number,
  requestedQuantity: number,
) {
  if (
    !Number.isSafeInteger(quantity) ||
    !Number.isSafeInteger(reservedQuantity) ||
    !Number.isSafeInteger(requestedQuantity) ||
    requestedQuantity < 1 ||
    quantity < requestedQuantity ||
    reservedQuantity < requestedQuantity ||
    reservedQuantity > quantity
  ) {
    return null;
  }

  return {
    quantity: quantity - requestedQuantity,
    reservedQuantity: reservedQuantity - requestedQuantity,
  };
}
