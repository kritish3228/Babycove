export function formatMoney(
  amountMinor: number,
  currency: "NPR" = "NPR",
  locale: "en-NP" = "en-NP",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amountMinor / 100);
}
