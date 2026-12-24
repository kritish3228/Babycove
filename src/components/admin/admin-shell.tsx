import Link from "next/link";

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-shell">
      <header className="admin-header">
        <Link aria-label="BabyCove home" className="brand" href="/">
          <span aria-hidden="true" className="brand__mark">
            b
          </span>
          <span>BabyCove</span>
        </Link>
        <p>Administration</p>
        <nav aria-label="Admin navigation">
          <Link href="/admin/products">Products</Link>
          <Link href="/admin/categories">Categories</Link>
          <Link href="/admin/orders">Orders</Link>
          <Link href="/admin/reviews">Reviews</Link>
          <Link href="/admin/shipping">Shipping</Link>
          <Link href="/">View store</Link>
        </nav>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
