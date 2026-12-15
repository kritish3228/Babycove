import Link from "next/link";

export function CategoryCard({
  category,
}: {
  category: { name: string; slug: string };
}) {
  return (
    <Link
      className="category-card"
      data-category={category.slug}
      href={`/shop?category=${encodeURIComponent(category.slug)}`}
    >
      <div aria-hidden="true" className="category-card__art">
        <span className="category-card__orb" />
        <span className="category-card__vessel category-card__vessel--one" />
        <span className="category-card__vessel category-card__vessel--two" />
      </div>
      <div className="category-card__label">
        <h3>{category.name}</h3>
        <span aria-hidden="true">↗</span>
      </div>
    </Link>
  );
}
