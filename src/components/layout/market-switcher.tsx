import { markets } from "@/config/markets";
import { setStoreMarket } from "@/modules/markets/actions";
import { getSelectedMarketCode } from "@/modules/markets/market-context";

export async function MarketSwitcher() {
  const marketCode = await getSelectedMarketCode();

  return (
    <form action={setStoreMarket} className="market-switcher" key={marketCode}>
      <label htmlFor="store-market">Market</label>
      <select
        aria-label="Shopping market"
        defaultValue={marketCode}
        id="store-market"
        name="marketCode"
      >
        {Object.values(markets).map((option) => (
          <option key={option.countryCode} value={option.countryCode}>
            {option.name} · {option.currency}
          </option>
        ))}
      </select>
      <button type="submit">Apply</button>
    </form>
  );
}
