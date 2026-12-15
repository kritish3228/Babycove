"use client";

export function StorefrontError({
  title,
  retry,
}: {
  title: string;
  retry: () => void;
}) {
  return (
    <main className="shop-page section-shell">
      <section className="catalog-empty" role="alert">
        <h1>{title}</h1>
        <p>Please try again. Your saved products and bag have not been changed.</p>
        <button className="button button--dark" onClick={retry} type="button">
          Try again
        </button>
      </section>
    </main>
  );
}
