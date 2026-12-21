"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { ProductWithStats } from "@/types/database";
import { ProductCard } from "@/components/store/ProductCard";
import { cn } from "@/lib/utils";

interface CatalogClientProps {
  products: ProductWithStats[];
  configured: boolean;
}

export function CatalogClient({ products, configured }: CatalogClientProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState<
    "featured" | "price_asc" | "price_desc" | "rating"
  >("featured");

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    let list = products;
    if (category !== "All") {
      list = list.filter((p) => p.category === category);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === "rating") {
      sorted.sort((a, b) => b.avg_rating - a.avg_rating);
    }
    return sorted;
  }, [products, category, search, sortBy]);

  return (
    <section id="catalog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 border-b border-[#e6e0d6] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
            Curated Edit
          </p>
          <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#1a1917] sm:text-4xl">
            Live Collection
          </h2>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c9589]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search kurtas, linen..."
              className="w-full rounded-full border border-[#e0d9cd] bg-white py-2 pl-10 pr-4 text-sm text-[#1a1917] placeholder:text-[#aba499] focus:border-[#9f5236] focus:outline-none sm:w-60"
            />
          </div>

          <div className="relative inline-flex items-center">
            <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[#6e6a63]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="appearance-none rounded-full border border-[#e0d9cd] bg-white py-2 pl-9 pr-8 text-xs font-semibold text-[#1a1917] focus:border-[#9f5236] focus:outline-none"
            >
              <option value="featured">Newest / Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Pills */}
      {categories.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold transition",
                category === cat
                  ? "bg-[#1a1917] text-white"
                  : "border border-[#e0d9cd] bg-white text-[#6e6a63] hover:border-[#1a1917] hover:text-[#1a1917]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {!configured ? (
        <div className="mt-10 rounded-3xl border border-amber-200 bg-amber-50/70 p-8 text-center">
          <h3 className="font-display text-2xl font-semibold text-[#1a1917]">
            Connect Supabase to Load Your Store
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#6e6a63]">
            Add your <code className="rounded bg-white px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">IMAGEKIT_PRIVATE_KEY</code> in{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">.env.local</code>, then run{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs">supabase/migrations/001_initial_schema.sql</code>{" "}
            and optional <code className="rounded bg-white px-1.5 py-0.5 text-xs">supabase/seed.sql</code>.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-12 rounded-3xl border border-[#e6e0d6] bg-white px-6 py-16 text-center">
          <p className="font-display text-2xl font-semibold text-[#1a1917]">
            {products.length === 0
              ? "No live products yet"
              : "No products match your filters"}
          </p>
          <p className="mt-2 text-sm text-[#6e6a63]">
            {products.length === 0
              ? "Sign in as Super Admin and publish products from /admin/products."
              : "Try clearing your search or choosing a different category."}
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
