"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ProductWithStats } from "@/types/database";
import { ProductGrid } from "@/components/store/ProductCard";
import { cn } from "@/lib/utils";

export function ShopClient({ products }: { products: ProductWithStats[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") || "";
  const cat = searchParams.get("cat") || "";
  const maxRaw = searchParams.get("max");
  const max = maxRaw ? Number(maxRaw) : undefined;

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [products]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!cat || p.category.toLowerCase() === cat.toLowerCase()) &&
        (!max || Number(p.price) <= max) &&
        (!needle ||
          p.title.toLowerCase().includes(needle) ||
          p.description.toLowerCase().includes(needle) ||
          p.category.toLowerCase().includes(needle))
    );
  }, [products, q, cat, max]);

  const updateParams = (patch: {
    cat?: string | null;
    max?: number | null;
    q?: string | null;
  }) => {
    const next = new URLSearchParams(searchParams.toString());
    if (patch.cat !== undefined) {
      if (patch.cat) next.set("cat", patch.cat);
      else next.delete("cat");
    }
    if (patch.max !== undefined) {
      if (patch.max) next.set("max", String(patch.max));
      else next.delete("max");
    }
    if (patch.q !== undefined) {
      if (patch.q) next.set("q", patch.q);
      else next.delete("q");
    }
    const qs = next.toString();
    router.push(qs ? `/shop?${qs}` : "/shop");
  };

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-4 py-2 text-sm transition",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "bg-card text-foreground hover:border-primary/40"
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl font-semibold md:text-4xl">
        {q ? `Results for “${q}”` : "Shop all"}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {list.length} product{list.length === 1 ? "" : "s"}
      </p>

      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2">
        <button
          type="button"
          className={chip(!cat)}
          onClick={() => updateParams({ cat: null })}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            className={chip(cat.toLowerCase() === c.toLowerCase())}
            onClick={() => updateParams({ cat: c })}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        {([undefined, 199, 299, 399] as const).map((m) => (
          <button
            key={m ?? "any"}
            type="button"
            className={cn(
              "rounded-full px-3 py-1.5 transition",
              max === m
                ? "bg-secondary font-semibold text-secondary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => updateParams({ max: m ?? null })}
          >
            {m ? `Under ₹${m}` : "Any price"}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {list.length ? (
          <ProductGrid products={list} />
        ) : (
          <div className="rounded-2xl border bg-card p-10 text-center">
            <p className="font-medium">No products match.</p>
            <Link
              href="/shop"
              className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
            >
              Clear filters
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
