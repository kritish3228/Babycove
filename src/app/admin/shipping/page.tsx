import type { Metadata } from "next";
import Link from "next/link";

import { AdminNotice } from "@/components/admin/admin-notice";
import { DEFAULT_MARKET, DEFAULT_MARKET_CODE } from "@/config/markets";
import { getAdminShippingZones } from "@/modules/shipping/data";
import { createShippingZone, updateShippingZone } from "@/modules/shipping/actions";
import { formatMinorUnits, minorUnitsToInput } from "@/modules/products/pricing";

export const metadata: Metadata = {
  title: "Shipping configuration",
  description: "Configure Nepal delivery areas and fees in NPR.",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AdminShippingPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const search = await searchParams;
  const market = DEFAULT_MARKET;
  const zones = await getAdminShippingZones(DEFAULT_MARKET_CODE);

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Delivery setup · Nepal</p>
          <h1>Shipping zones</h1>
          <p>
            Delivery remains unavailable in any area of Nepal without an
            available, priced zone.
          </p>
        </div>
        <Link className="admin-button admin-button--secondary" href="/admin/orders">
          Manage orders
        </Link>
      </div>
      <AdminNotice notice={search.notice} />

      <div className="admin-content-grid shipping-admin-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <h2>Configured Nepal zones</h2>
            <p>
              {market.currency} fees are entered by an administrator. No fee or
              coverage is assumed.
            </p>
          </div>
          {zones.length === 0 ? (
            <div className="admin-empty">
              <h3>No delivery zones configured</h3>
              <p>
                Checkout will not promise service or display a delivery fee
                until a Nepal zone is configured and enabled.
              </p>
            </div>
          ) : (
            <div className="shipping-zone-list">
              {zones.map((zone) => (
                <details className="shipping-zone-card" key={zone.id}>
                  <summary>
                    <strong>{zone.name}</strong>
                    <span>
                      {[
                        zone.region,
                        zone.district,
                        zone.municipality,
                      ]
                        .filter(Boolean)
                        .join(" / ")}
                    </span>
                    <span>
                      {zone.isAvailable && zone.feeAmountMinor !== null
                        ? `Available · ${formatMinorUnits(zone.feeAmountMinor, DEFAULT_MARKET_CODE)}`
                        : "Unavailable"}
                    </span>
                  </summary>
                  <ShippingZoneForm
                    action={updateShippingZone.bind(null, zone.id)}
                    zone={zone}
                  />
                </details>
              ))}
            </div>
          )}
        </section>

        <section className="admin-panel">
          <h2>Add a Nepal delivery zone</h2>
          <p>
            Configure only locations and fees that your operations team has
            confirmed. Leave the zone unavailable until both are confirmed.
          </p>
          <ShippingZoneForm action={createShippingZone} />
        </section>
      </div>
    </section>
  );
}

function ShippingZoneForm({
  action,
  zone,
}: {
  action: (formData: FormData) => Promise<void>;
  zone?: {
    name: string;
    region: string;
    district: string | null;
    municipality: string | null;
    feeAmountMinor: number | null;
    isAvailable: boolean;
  };
}) {
  return (
    <form action={action} className="admin-form shipping-zone-form">
      <input name="marketCode" type="hidden" value={DEFAULT_MARKET_CODE} />
      <label className="admin-field">
        Zone name
        <input
          defaultValue={zone?.name ?? ""}
          maxLength={120}
          name="name"
          placeholder="Nepal delivery area"
          required
        />
      </label>
      <label className="admin-field">
        Province
        <input
          defaultValue={zone?.region ?? ""}
          maxLength={120}
          name="region"
          required
        />
      </label>
      <label className="admin-field">
        District (optional for province-wide coverage)
        <input
          defaultValue={zone?.district ?? ""}
          maxLength={120}
          name="district"
        />
      </label>
      <label className="admin-field">
        Municipality (optional)
        <input
          defaultValue={zone?.municipality ?? ""}
          maxLength={120}
          name="municipality"
        />
      </label>
      <label className="admin-field">
        Delivery fee ({DEFAULT_MARKET.currency})
        <input
          defaultValue={minorUnitsToInput(zone?.feeAmountMinor)}
          inputMode="decimal"
          name="feeAmountMinor"
          placeholder="Leave blank until configured"
        />
      </label>
      <label className="admin-checkbox">
        <input
          defaultChecked={zone?.isAvailable ?? false}
          name="isAvailable"
          type="checkbox"
        />
        Delivery available for this zone
      </label>
      <p className="admin-help">
        A more specific unavailable zone overrides a broader zone. Zero is
        accepted only when explicitly entered as a fee.
      </p>
      <button className="admin-button" type="submit">
        {zone ? "Save zone" : "Add zone"}
      </button>
    </form>
  );
}
