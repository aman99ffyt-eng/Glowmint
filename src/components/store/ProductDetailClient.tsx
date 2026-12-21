"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Film,
  ImageOff,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import type { Product } from "@/types/database";
import { useCart } from "@/components/providers/CartProvider";
import { WhatsAppButton } from "@/components/store/WhatsAppButton";
import { MediaLightbox } from "@/components/ui/MediaLightbox";
import {
  cn,
  formatINR,
  getDiscountPercent,
  normalizeMediaList,
  optimizeMediaUrl,
} from "@/lib/utils";

interface ProductDetailClientProps {
  product: Product;
  avgRating: number;
  reviewCount: number;
}

export function ProductDetailClient({
  product,
  avgRating,
  reviewCount,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const media = normalizeMediaList(product.media_urls);

  const [active, setActive] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

  const activeMedia = media[active];
  const coverImage =
    media.find((m) => m.type === "image")?.url || media[0]?.url || "";
  const discount = getDiscountPercent(
    Number(product.price),
    product.compare_price ? Number(product.compare_price) : null
  );

  const handleAddToCart = () => {
    if (product.stock <= 0) return;
    addItem(
      {
        product_id: product.id,
        slug: product.slug,
        title: product.title,
        price: Number(product.price),
        compare_price: product.compare_price
          ? Number(product.compare_price)
          : null,
        image_url: coverImage,
        stock: product.stock,
      },
      quantity
    );
  };

  const handleBuyNow = () => {
    if (product.stock <= 0) return;
    addItem(
      {
        product_id: product.id,
        slug: product.slug,
        title: product.title,
        price: Number(product.price),
        compare_price: product.compare_price
          ? Number(product.compare_price)
          : null,
        image_url: coverImage,
        stock: product.stock,
      },
      quantity
    );
    router.push("/checkout");
  };

  return (
    <div className="mx-auto max-w-6xl pb-24 md:px-4 md:py-10 md:pb-10">
      <div className="md:grid md:grid-cols-2 md:gap-10">
        {/* Square Sajni Image / Video Gallery */}
        <div>
          <div
            onClick={() => activeMedia && setLightboxIdx(active)}
            className="aspect-square cursor-zoom-in overflow-hidden bg-muted md:rounded-3xl"
          >
            {activeMedia ? (
              activeMedia.type === "video" ? (
                <video
                  key={activeMedia.url}
                  src={activeMedia.url}
                  controls
                  playsInline
                  onClick={(e) => e.stopPropagation()}
                  className="h-full w-full bg-black object-contain"
                />
              ) : (
                <img
                  src={optimizeMediaUrl(activeMedia.url, { width: 1100 })}
                  alt={product.title}
                  className="h-full w-full object-cover"
                />
              )
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <ImageOff className="h-10 w-10" />
              </div>
            )}
          </div>

          {media.length > 1 && (
            <div className="flex gap-2 overflow-x-auto px-4 pt-3 md:px-0">
              {media.map((src, i) => (
                <button
                  key={`${src.url}-${i}`}
                  type="button"
                  onClick={() => setActive(i)}
                  className={cn(
                    "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-muted",
                    i === active ? "border-primary" : "border-transparent"
                  )}
                  aria-label={`Media ${i + 1}`}
                >
                  {src.type === "video" ? (
                    <>
                      <video
                        src={src.url}
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                        <Film className="h-4 w-4" />
                      </span>
                    </>
                  ) : (
                    <img
                      src={optimizeMediaUrl(src.url, { width: 200 })}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sajni Info Column */}
        <div className="px-4 pt-5 md:px-0 md:pt-0">
          {product.category && (
            <Link
              href={`/shop?cat=${encodeURIComponent(product.category)}`}
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-primary"
            >
              {product.category}
            </Link>
          )}

          <h1 className="font-display mt-1 text-2xl font-semibold leading-tight text-foreground md:text-4xl">
            {product.title}
          </h1>

          {/* Clickable Rating Badge */}
          <a
            href="#product-reviews"
            className="group mt-2 inline-flex items-center gap-2 text-left text-sm transition-colors"
          >
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={cn(
                    "h-4 w-4",
                    reviewCount > 0 && n <= Math.round(avgRating)
                      ? "fill-amber-400 text-amber-400"
                      : "fill-muted text-muted-foreground/30"
                  )}
                />
              ))}
            </div>
            {reviewCount > 0 ? (
              <>
                <span className="font-semibold text-foreground group-hover:text-primary">
                  {avgRating.toFixed(1)}
                </span>
                <span className="flex items-center text-xs text-muted-foreground group-hover:underline">
                  ({reviewCount} {reviewCount === 1 ? "rating" : "ratings"} · See reviews
                  <ChevronRight className="ml-0.5 h-3 w-3" />)
                </span>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">
                No reviews yet ·{" "}
                <span className="font-medium text-primary underline">
                  Be the first to review
                </span>
              </span>
            )}
          </a>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-3xl font-semibold text-primary">
              {formatINR(Number(product.price))}
            </span>
            {discount > 0 && (
              <>
                <span className="text-muted-foreground line-through">
                  {formatINR(Number(product.compare_price))}
                </span>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {discount}% off
                </span>
              </>
            )}
          </div>

          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            {product.stock > 0
              ? product.stock <= 5
                ? `Only ${product.stock} left in stock`
                : "In stock · Available for order confirmation"
              : "Currently out of stock"}
          </p>

          {product.description && (
            <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          )}

          {/* Qty & Buttons */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-full border bg-card p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[32px] text-center text-sm font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(Math.max(1, product.stock), q + 1)
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-muted"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border-2 border-primary bg-card text-sm font-semibold text-primary transition hover:bg-primary/5 disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" /> Add to Bag
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
              className="flex h-12 w-full items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              Order Now · {formatINR(Number(product.price) * quantity)}
            </button>

            <WhatsAppButton
              message={`Hi Glowmint, I'd like to ask about "${product.title}" (${formatINR(Number(product.price))}).`}
              label="Ask on WhatsApp"
            />
          </div>

          <div className="mt-6 space-y-2.5 rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
            <p className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 shrink-0 text-primary" />
              Delivery in 3–7 working days after confirmation
            </p>
            <p className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
              Razorpay, Cashfree, PhonePe &amp; UPI secured checkout
            </p>
            <p className="flex items-center gap-2.5">
              <RotateCcw className="h-4 w-4 shrink-0 text-primary" />
              Easy complaint &amp; replacement tracking in My Orders
            </p>
          </div>
        </div>
      </div>

      {/* Sticky mobile CTA bar matching Sajni */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t bg-background/95 p-3 backdrop-blur md:hidden">
        <div className="min-w-0">
          <p className="text-lg font-bold leading-none text-primary">
            {formatINR(Number(product.price))}
          </p>
          {discount > 0 && (
            <p className="text-[11px] text-muted-foreground line-through">
              {formatINR(Number(product.compare_price))}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={product.stock <= 0}
          onClick={handleBuyNow}
          className="flex h-11 flex-1 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
        >
          Order Now
        </button>
      </div>

      <MediaLightbox
        items={media}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={(idx) => setLightboxIdx(idx)}
      />
    </div>
  );
}
