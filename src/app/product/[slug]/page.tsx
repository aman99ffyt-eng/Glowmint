import { notFound } from "next/navigation";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import { ReviewSection } from "@/components/store/ReviewSection";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";
import type { Product, Review } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ProductSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { slug } = await params;
  const supabase = await createClient();

  const { data: productData } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .eq("is_live", true)
    .maybeSingle();

  if (!productData) notFound();

  const product = {
    ...productData,
    price: Number(productData.price),
    compare_price: productData.compare_price
      ? Number(productData.compare_price)
      : null,
  } as Product;

  const { data: reviewsData } = await supabase
    .from("reviews")
    .select("*")
    .eq("product_id", product.id)
    .order("created_at", { ascending: false });

  const reviews = (reviewsData ?? []) as Review[];
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length
      : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <ProductDetailClient
          product={product}
          avgRating={avgRating}
          reviewCount={reviews.length}
        />
        <ReviewSection
          productId={product.id}
          productTitle={product.title}
          initialReviews={reviews}
        />
      </main>
      <Footer />
    </div>
  );
}
