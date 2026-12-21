import { Suspense } from "react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ShopClient } from "@/components/store/ShopClient";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type { ProductWithStats } from "@/types/database";

export const dynamic = "force-dynamic";

async function loadShopProducts(): Promise<ProductWithStats[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data: raw } = await supabase
    .from("products")
    .select("*")
    .eq("is_live", true)
    .order("created_at", { ascending: false });

  const list = raw ?? [];
  const ratingMap = new Map<string, { sum: number; count: number }>();

  if (list.length > 0) {
    const { data: ratings } = await supabase
      .from("reviews")
      .select("product_id, rating")
      .in(
        "product_id",
        list.map((p) => p.id)
      );
    for (const r of ratings ?? []) {
      const cur = ratingMap.get(r.product_id) ?? { sum: 0, count: 0 };
      cur.sum += Number(r.rating);
      cur.count += 1;
      ratingMap.set(r.product_id, cur);
    }
  }

  return list.map((p) => {
    const stats = ratingMap.get(p.id);
    return {
      ...p,
      price: Number(p.price),
      compare_price: p.compare_price ? Number(p.compare_price) : null,
      avg_rating: stats ? stats.sum / stats.count : 0,
      review_count: stats?.count ?? 0,
    };
  });
}

export default async function ShopPage() {
  const products = await loadShopProducts();
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
              Loading collection…
            </div>
          }
        >
          <ShopClient products={products} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
