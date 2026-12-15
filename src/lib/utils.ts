export function formatMoney(
  amountMinor: number,
  currency: "NPR" | "INR",
  locale: "en-NP" | "en-IN",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}
