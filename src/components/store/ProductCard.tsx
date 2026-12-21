"use client";

import Link from "next/link";
import { Film, ImageOff, Plus, Star } from "lucide-react";
import type { ProductWithStats } from "@/types/database";
import { useCart } from "@/components/providers/CartProvider";
import {
  formatINR,
  getDiscountPercent,
  normalizeMediaList,
  optimizeMediaUrl,
} from "@/lib/utils";

export function ProductCard({ product }: { product: ProductWithStats }) {
  const { addItem } = useCart();
  const media = normalizeMediaList(product.media_urls);
  const coverImage = media.find((m) => m.type === "image")?.url;
  const firstMedia = media[0];
  const hasVideo = media.some((m) => m.type === "video");
  const discount = getDiscountPercent(
    Number(product.price),
    product.compare_price ? Number(product.compare_price) : null
  );

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock <= 0) return;
    addItem({
      product_id: product.id,
      slug: product.slug,
      title: product.title,
      price: Number(product.price),
      compare_price: product.compare_price ? Number(product.compare_price) : null,
      image_url: coverImage || firstMedia?.url || "",
      stock: product.stock,
    });
  };

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
        {coverImage ? (
          <img
            src={optimizeMediaUrl(coverImage, { width: 700 })}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : firstMedia?.type === "video" ? (
          <video
            src={firstMedia.url}
            muted
            loop
            playsInline
            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
            onMouseLeave={(e) => e.currentTarget.pause()}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageOff className="h-8 w-8" />
          </div>
        )}

        {discount > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-primary shadow-xs">
            {discount}% off
          </span>
        )}

        {hasVideo && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
            <Film className="h-3 w-3" /> Video
          </span>
        )}

        {product.stock > 0 && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-card/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:bg-primary hover:text-primary-foreground md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
            aria-label={`Add ${product.title} to bag`}
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        )}
      </div>

      <div className="mt-2.5 px-0.5">
        <p className="line-clamp-2 text-sm leading-snug text-foreground group-hover:text-primary">
          {product.title}
        </p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-foreground">
              {formatINR(Number(product.price))}
            </span>
            {discount > 0 && (
              <span className="text-xs text-muted-foreground line-through">
                {formatINR(Number(product.compare_price))}
              </span>
            )}
          </p>
          {product.review_count > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-foreground">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.avg_rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: ProductWithStats[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}

export function ProductRail({
  title,
  products,
  cta,
}: {
  title: string;
  products: ProductWithStats[];
  cta?: { label: string; max?: number };
}) {
  if (products.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-12">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-2xl font-semibold md:text-3xl">{title}</h2>
        {cta && (
          <Link
            href={cta.max ? `/shop?max=${cta.max}` : "/shop"}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {cta.label}
          </Link>
        )}
      </div>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
        {products.slice(0, 8).map((p) => (
          <div key={p.id} className="w-[44%] shrink-0 snap-start md:w-auto">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
