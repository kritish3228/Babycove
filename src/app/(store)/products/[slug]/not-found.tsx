import Link from "next/link";

export default function ProductNotFound() {
  return (
    <main className="shop-page section-shell">
      <section className="catalog-empty">
        <p className="eyebrow">BabyCove</p>
        <h1>Product not found</h1>
        <p>This product may be unavailable or no longer active.</p>
        <Link className="button button--dark" href="/shop">
          Browse products
        </Link>
      </section>
    </main>
  );
}
