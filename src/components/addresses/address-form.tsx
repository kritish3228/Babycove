import type { MarketConfiguration } from "@/config/markets";

type AddressValue = {
  fullName: string;
  phone: string | null;
  region: string | null;
  district: string | null;
  municipality: string | null;
  wardNumber: string | null;
  line1: string;
  line2: string | null;
  city: string;
  postalCode: string | null;
  deliveryInstructions: string | null;
};

type AddressFormAction = (formData: FormData) => Promise<void>;

export function AddressForm({
  action,
  market,
  address,
  returnTo,
  title,
}: {
  action: AddressFormAction;
  market: MarketConfiguration;
  address?: AddressValue;
  returnTo: "addresses" | "checkout";
  title: string;
}) {
  const isNepal = market.countryCode === "NP";

  return (
    <form action={action} className="address-form">
      <h2>{title}</h2>
      <input name="returnTo" type="hidden" value={returnTo} />
      <label className="catalog-field">
        Recipient name
        <input
          autoComplete="name"
          defaultValue={address?.fullName ?? ""}
          maxLength={120}
          name="fullName"
          required
        />
      </label>
      <label className="catalog-field">
        Phone number
        <input
          autoComplete="tel"
          defaultValue={address?.phone ?? ""}
          maxLength={24}
          name="phone"
          placeholder={isNepal ? "+977 98XXXXXXXX" : "+91 98XXXXXXXX"}
          required
          type="tel"
        />
      </label>
      <label className="catalog-field">
        {isNepal ? "Province" : "State"}
        <input
          autoComplete="address-level1"
          defaultValue={address?.region ?? ""}
          maxLength={100}
          name="region"
          required
        />
      </label>
      {isNepal ? (
        <>
          <label className="catalog-field">
            District
            <input
              autoComplete="address-level2"
              defaultValue={address?.district ?? ""}
              maxLength={100}
              name="district"
              required
            />
          </label>
          <label className="catalog-field">
            Municipality or rural municipality
            <input
              defaultValue={address?.municipality ?? ""}
              maxLength={120}
              name="municipality"
              required
            />
          </label>
          <label className="catalog-field">
            Ward number
            <input
              defaultValue={address?.wardNumber ?? ""}
              maxLength={3}
              min={1}
              name="wardNumber"
              required
              type="number"
            />
          </label>
        </>
      ) : (
        <>
          <label className="catalog-field">
            District (optional)
            <input
              autoComplete="address-level2"
              defaultValue={address?.district ?? ""}
              maxLength={100}
              name="district"
            />
          </label>
          <label className="catalog-field">
            City
            <input
              autoComplete="address-level2"
              defaultValue={address?.city ?? ""}
              maxLength={120}
              name="city"
              required
            />
          </label>
          <label className="catalog-field">
            PIN code
            <input
              autoComplete="postal-code"
              defaultValue={address?.postalCode ?? ""}
              inputMode="numeric"
              maxLength={6}
              name="postalCode"
              required
            />
          </label>
        </>
      )}
      <label className="catalog-field">
        Street and detailed address
        <input
          autoComplete="address-line1"
          defaultValue={address?.line1 ?? ""}
          maxLength={200}
          name="line1"
          required
        />
      </label>
      <label className="catalog-field">
        Locality or nearby landmark (optional)
        <input
          autoComplete="address-line2"
          defaultValue={address?.line2 ?? ""}
          maxLength={200}
          name="line2"
        />
      </label>
      {isNepal ? (
        <label className="catalog-field">
          Postal code (optional)
          <input
            autoComplete="postal-code"
            defaultValue={address?.postalCode ?? ""}
            maxLength={20}
            name="postalCode"
          />
        </label>
      ) : null}
      <label className="catalog-field">
        Delivery instructions (optional)
        <textarea
          defaultValue={address?.deliveryInstructions ?? ""}
          maxLength={500}
          name="deliveryInstructions"
          rows={3}
        />
      </label>
      <button className="button button--dark" type="submit">
        Save address
      </button>
    </form>
  );
}
