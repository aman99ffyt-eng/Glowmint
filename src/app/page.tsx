import Link from "next/link";
import { PhoneCall, Sparkles, Truck, Wallet } from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductGrid, ProductRail } from "@/components/store/ProductCard";
import { FaqList, HOME_FAQS } from "@/components/store/Faq";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type { ProductWithStats } from "@/types/database";

export const dynamic = "force-dynamic";

async function loadProducts(): Promise<ProductWithStats[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = await createClient();
    const { data: productsRaw } = await supabase
      .from("products")
      .select("*")
      .eq("is_live", true)
      .order("created_at", { ascending: false });

    const list = productsRaw ?? [];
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
  } catch (err) {
    console.error("Failed loading Glowmint products:", err);
    return [];
  }
}

export default async function HomePage() {
  const products = await loadProducts();

  const trending = products.filter(
    (p) =>
      p.category.toLowerCase().includes("trending") ||
      p.category.toLowerCase().includes("bag") ||
      p.category.toLowerCase().includes("jewel")
  );
  const u199 = products.filter((p) => Number(p.price) <= 199);
  const u299 = products.filter(
    (p) => Number(p.price) > 199 && Number(p.price) <= 299
  );
  const newest = products.slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* Exact Sajni Hero */}
        <section className="relative overflow-hidden">
          <img
            src="/hero.jpg"
            alt="Bags, earrings and hair accessories on linen"
            width={1600}
            height={1104}
            className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/10" />
          <div className="relative mx-auto max-w-6xl px-4 py-16 md:py-28">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-foreground/80">
              Everything ₹99 – ₹399
            </p>
            <h1 className="font-display mt-3 max-w-md text-4xl font-semibold leading-[1.05] text-foreground md:max-w-xl md:text-6xl">
              Little luxuries, <em className="text-primary">not</em> luxury
              prices.
            </h1>
            <p className="mt-4 max-w-sm text-base text-muted-foreground md:max-w-md md:text-lg">
              A short list of bags, jewellery and accessories we&apos;d actually
              carry ourselves. Secure checkout &amp; verified photo reviews.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/shop"
                className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Shop the collection
              </Link>
              <Link
                href="/shop?max=199"
                className="inline-flex h-12 items-center justify-center rounded-full border border-primary/30 bg-card/70 px-8 text-base font-semibold text-primary transition hover:bg-card"
              >
                Under ₹199
              </Link>
            </div>
          </div>
        </section>

        {products.length === 0 ? (
          <section className="mx-auto max-w-6xl px-4 pt-14 text-center">
            <h2 className="text-2xl font-semibold">
              New collection coming soon
            </h2>
            <p className="mt-2 text-muted-foreground">
              We&apos;re adding our first products. Check back shortly.
            </p>
          </section>
        ) : (
          <>
            <ProductRail
              title="Trending Finds"
              products={trending.length > 0 ? trending : products.slice(0, 4)}
            />
            <ProductRail
              title="Under ₹199"
              products={u199}
              cta={{ label: "See all", max: 199 }}
            />
            <ProductRail
              title="Under ₹299"
              products={u299}
              cta={{ label: "See all", max: 299 }}
            />
            <ProductRail title="New Arrivals" products={newest} />

            <section className="mx-auto max-w-6xl px-4 pt-14">
              <h2 className="mb-5 text-2xl font-semibold md:text-3xl">
                The full collection
              </h2>
              <ProductGrid products={products} />
            </section>
          </>
        )}

        {/* Why shop with Sajni */}
        <section className="mx-auto max-w-6xl px-4 pt-16">
          <h2 className="text-2xl font-semibold md:text-3xl">
            Why shop with Glowmint
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Sparkles,
                t: "Small & curated",
                d: "A short list of products we picked one by one — no endless scrolling.",
              },
              {
                icon: Wallet,
                t: "Flexible payments",
                d: "Razorpay, Cashfree, PhonePe & UPI enabled directly by our store admin.",
              },
              {
                icon: PhoneCall,
                t: "Confirmed personally",
                d: "We verify your order before dispatch and answer complaints live.",
              },
              {
                icon: Truck,
                t: "All-India delivery",
                d: "Usually 3–7 working days after confirmation with live order tracking.",
              },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-2xl border bg-card p-5">
                <Icon className="h-6 w-6 text-primary" />
                <p className="mt-3 font-semibold text-foreground">{t}</p>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-4 pt-16">
          <h2 className="text-2xl font-semibold md:text-3xl">
            Questions, answered
          </h2>
          <div className="mt-4">
            <FaqList items={HOME_FAQS} />
          </div>
          <Link
            href="/faq"
            className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
          >
            All FAQs →
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
