import type { OrderItem } from "@prisma/client";

import type { MarketCode } from "@/config/markets";
import { formatMinorUnits } from "@/modules/products/pricing";

export function OrderItems({
  items,
  marketCode,
}: {
  items: OrderItem[];
  marketCode: MarketCode;
}) {
  return (
    <ul className="order-items">
      {items.map((item) => (
        <li key={item.id}>
          <div>
            <strong>{item.productName}</strong>
            <span>SKU: {item.productSku ?? "Historical item"}</span>
            {item.variantName ? <span>Option: {item.variantName}</span> : null}
            {item.variantSku ? <span>Variant SKU: {item.variantSku}</span> : null}
            {item.variantAttributes ? (
              <span>Attributes: {JSON.stringify(item.variantAttributes)}</span>
            ) : null}
            <span>Quantity: {item.quantity}</span>
            {item.discountAmountMinor > 0 ? (
              <span>
                Discount:{" "}
                {formatMinorUnits(item.discountAmountMinor, marketCode)}
              </span>
            ) : null}
          </div>
          <strong>{formatMinorUnits(item.lineTotalMinor, marketCode)}</strong>
        </li>
      ))}
    </ul>
  );
}
