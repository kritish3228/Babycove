import Link from "next/link";

import { markets } from "@/config/markets";

export function StoreFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner section-shell">
        <div>
          <Link
            aria-label="BabyCove home"
            className="brand brand--footer"
            href="/"
          >
            <span aria-hidden="true" className="brand__mark">
              b
            </span>
            <span>BabyCove</span>
          </Link>
          <p className="site-footer__tagline">
            Thoughtful care for little ones and you.
          </p>
        </div>
        <div className="site-footer__markets">
          <p>Supported shopping markets</p>
          <ul>
            {Object.values(markets).map((market) => (
              <li key={market.countryCode}>
                {market.name} <span>·</span> {market.currency}
              </li>
            ))}
          </ul>
        </div>
        <p className="site-footer__copyright">© BabyCove</p>
      </div>
    </footer>
  );
}
