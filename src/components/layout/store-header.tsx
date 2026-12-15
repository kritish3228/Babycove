import { Suspense } from "react";
import Link from "next/link";

import { MarketSwitcher } from "@/components/layout/market-switcher";
import { isCurrentAdmin } from "@/lib/auth-guard";

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="19"
      viewBox="0 0 24 24"
      width="19"
    >
      <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.6" />
      <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      viewBox="0 0 24 24"
      width="20"
    >
      <circle cx="12" cy="8" r="3.3" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5.2 20c.5-3.1 3.2-5.2 6.8-5.2s6.3 2.1 6.8 5.2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      viewBox="0 0 24 24"
      width="20"
    >
      <path
        d="M5 8.5h14l1 12H4l1-12Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <path
        d="M9 9V6a3 3 0 0 1 6 0v3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function StoreHeader() {
  return (
    <>
      <div className="announcement">
        <p>Thoughtful everyday essentials for little ones and you</p>
      </div>
      <header className="site-header">
        <div className="site-header__main section-shell">
          <Link aria-label="BabyCove home" className="brand" href="/">
            <span aria-hidden="true" className="brand__mark">
              b
            </span>
            <span>BabyCove</span>
          </Link>

          <nav aria-label="Main navigation" className="desktop-nav">
            <Link href="/shop">Shop</Link>
            <Link href="/#categories">Collections</Link>
          </nav>

          <div className="header-actions">
            <form action="/shop" className="search-field" role="search">
              <button aria-label="Search products" type="submit">
                <SearchIcon />
              </button>
              <input
                aria-label="Search BabyCove"
                name="q"
                placeholder="Search"
              />
            </form>
            <Link className="header-icon-link" href="/wishlist">
              Wishlist
            </Link>
            <Suspense fallback={null}>
              <AdminDashboardLink />
            </Suspense>
            <Link
              aria-label="Account"
              className="header-icon-link"
              href="/account"
            >
              <AccountIcon />
              <span>Account</span>
            </Link>
            <Link
              aria-label="Shopping bag"
              className="header-icon-link"
              href="/cart"
            >
              <BagIcon />
              <span>Bag</span>
            </Link>
          </div>
        </div>
        <nav aria-label="Mobile navigation" className="mobile-nav">
          <Link href="/shop">Shop</Link>
          <Link href="/#categories">Collections</Link>
        </nav>
        <div className="site-header__market section-shell">
          <Suspense fallback={<span className="market-switcher-loading">Choose your market</span>}>
            <MarketSwitcher />
          </Suspense>
        </div>
      </header>
    </>
  );
}

async function AdminDashboardLink() {
  if (!(await isCurrentAdmin())) {
    return null;
  }

  return (
    <Link className="header-icon-link" href="/admin/products">
      Admin Dashboard
    </Link>
  );
}
