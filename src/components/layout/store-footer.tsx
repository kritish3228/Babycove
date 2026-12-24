import Link from "next/link";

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
            Thoughtful care for little ones and you across Nepal.
          </p>
        </div>
        <div className="site-footer__markets">
          <p>Nepal store</p>
          <ul>
            <li>
              Nepal <span>·</span> NPR (Rs.) <span>·</span> Cash on Delivery
            </li>
          </ul>
        </div>
        <p className="site-footer__copyright">© BabyCove Nepal</p>
      </div>
    </footer>
  );
}
