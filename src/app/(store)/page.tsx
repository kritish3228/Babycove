import { Suspense } from "react";
import Link from "next/link";

import { CategoryCard } from "@/components/shared/category-card";
import { getActiveCategories } from "@/modules/categories/data/categories";

export default function HomePage() {
  return (
    <main>
      <section className="hero section-shell">
        <div className="hero__copy">
          <p className="eyebrow">A little care, every day</p>
          <h1>Everyday care, made a little more special.</h1>
          <p className="hero__description">
            A thoughtful destination for little ones, and the care you make
            time for yourself.
          </p>
          <Link className="button button--dark" href="/shop">
            Shop the collection <span aria-hidden="true">↗</span>
          </Link>
          <p className="hero__note">Baby care · Beauty · Everyday essentials</p>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="hero-art__halo" />
          <div className="hero-art__sun" />
          <div className="hero-art__bottle">
            <span />
          </div>
          <div className="hero-art__jar">
            <span />
          </div>
          <div className="hero-art__tube">
            <span />
          </div>
          <div className="hero-art__caption">A softer kind of everyday</div>
          <div className="hero-art__spark hero-art__spark--one">✳</div>
          <div className="hero-art__spark hero-art__spark--two">✳</div>
        </div>
      </section>

      <section className="category-section section-shell" id="categories">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Find your everyday</p>
            <h2>Care for every part of life</h2>
          </div>
          <p>
            Explore the collections we’re bringing together for you and your
            family.
          </p>
        </div>
        <Suspense fallback={<p role="status">Loading collections…</p>}>
          <CategoryList />
        </Suspense>
      </section>

      <section className="featured-section" id="featured">
        <div className="featured-section__inner section-shell">
          <div className="featured-art" aria-hidden="true">
            <div className="featured-art__shape featured-art__shape--one" />
            <div className="featured-art__shape featured-art__shape--two" />
            <div className="featured-art__shape featured-art__shape--three" />
          </div>
          <div className="featured-copy">
            <p className="eyebrow">Featured products</p>
            <h2>Thoughtful finds for everyday care.</h2>
            <p>
              Browse products selected for little ones, family care, and
              everyday routines.
            </p>
            <Link className="button button--dark" href="/shop">
              Browse all products <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

async function CategoryList() {
  const categories = await getActiveCategories();

  if (categories.length === 0) {
    return <p className="empty-collections">Collections are being prepared.</p>;
  }

  return (
    <div className="category-grid">
      {categories.map((category) => (
        <CategoryCard key={category.id} category={category} />
      ))}
    </div>
  );
}
