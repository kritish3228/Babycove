"use client";

export default function ShopError({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="shop-page section-shell">
      <section className="catalog-empty" role="alert">
        <h1>We couldn’t load the catalogue</h1>
        <p>Please try again. Your search and filters have not been changed.</p>
        <button className="button button--dark" onClick={retry} type="button">
          Try again
        </button>
      </section>
    </main>
  );
}
