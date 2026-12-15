import Link from "next/link";

import type { CatalogSearch } from "@/modules/shopping/validation";

type CatalogCategoryOption = {
  id: string;
  name: string;
  slug: string;
  children: { id: string; name: string; slug: string }[];
};

function priceInputValue(amountMinor: number | undefined) {
  if (amountMinor === undefined) {
    return "";
  }

  return `${Math.floor(amountMinor / 100)}.${String(amountMinor % 100).padStart(2, "0")}`;
}

export function CatalogFilters({
  categories,
  filters,
}: {
  categories: CatalogCategoryOption[];
  filters: CatalogSearch;
}) {
  return (
    <form action="/shop" className="catalog-filters" method="get">
      <label className="catalog-field">
        Search
        <input
          defaultValue={filters.q}
          maxLength={100}
          name="q"
          placeholder="Name, brand, or SKU"
          type="search"
        />
      </label>
      <label className="catalog-field">
        Collection
        <select defaultValue={filters.category ?? ""} name="category">
          <option value="">All collections</option>
          {categories.map((category) => (
            <optgroup key={category.id} label={category.name}>
              <option value={category.slug}>{category.name}</option>
              {category.children.map((child) => (
                <option key={child.id} value={child.slug}>
                  {child.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="catalog-field">
        Minimum price
        <input
          defaultValue={priceInputValue(filters.minPrice)}
          inputMode="decimal"
          name="minPrice"
          placeholder="0.00"
        />
      </label>
      <label className="catalog-field">
        Maximum price
        <input
          defaultValue={priceInputValue(filters.maxPrice)}
          inputMode="decimal"
          name="maxPrice"
          placeholder="Any"
        />
      </label>
      <label className="catalog-field">
        Availability
        <select defaultValue={filters.availability} name="availability">
          <option value="all">All products</option>
          <option value="in-stock">In stock</option>
          <option value="out-of-stock">Out of stock</option>
        </select>
      </label>
      <label className="catalog-field">
        Sort by
        <select defaultValue={filters.sort} name="sort">
          <option value="newest">Newest</option>
          <option value="name">Name</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
      <div className="catalog-filter-actions">
        <button className="button button--dark" type="submit">
          Apply filters
        </button>
        <Link href="/shop">Clear all</Link>
      </div>
    </form>
  );
}

export function CatalogPagination({
  filters,
  pageCount,
}: {
  filters: CatalogSearch;
  pageCount: number;
}) {
  if (pageCount <= 1) {
    return null;
  }

  const hrefFor = (page: number) => {
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    if (filters.category) params.set("category", filters.category);
    if (filters.minPrice !== undefined) {
      params.set("minPrice", priceInputValue(filters.minPrice));
    }
    if (filters.maxPrice !== undefined) {
      params.set("maxPrice", priceInputValue(filters.maxPrice));
    }
    if (filters.availability !== "all") {
      params.set("availability", filters.availability);
    }
    if (filters.sort !== "newest") params.set("sort", filters.sort);
    params.set("page", String(page));
    return `/shop?${params.toString()}`;
  };

  return (
    <nav aria-label="Product pages" className="catalog-pagination">
      {filters.page > 1 ? (
        <Link href={hrefFor(filters.page - 1)}>Previous</Link>
      ) : (
        <span aria-disabled="true">Previous</span>
      )}
      <span aria-current="page">
        Page {filters.page} of {pageCount}
      </span>
      {filters.page < pageCount ? (
        <Link href={hrefFor(filters.page + 1)}>Next</Link>
      ) : (
        <span aria-disabled="true">Next</span>
      )}
    </nav>
  );
}
