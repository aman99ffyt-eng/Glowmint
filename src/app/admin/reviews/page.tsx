"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import type { MediaItem, Review } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { AccessDenied } from "@/components/admin/AccessDenied";
import { StarRating } from "@/components/ui/StarRating";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { MediaUploader } from "@/components/ui/MediaUploader";
import {
  cn,
  formatDate,
  hasPermission,
  normalizeMediaList,
  optimizeMediaUrl,
} from "@/lib/utils";

interface ProductOption {
  id: string;
  title: string;
  slug: string;
  is_live: boolean;
}

export default function AdminReviewsPage() {
  const { profile } = useAuth();
  const allowed = hasPermission(profile, "can_moderate_reviews");

  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"all" | "seeded" | "customer">("all");

  // Seeded Review Form state
  const [productId, setProductId] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerLocation, setReviewerLocation] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [mediaUrls, setMediaUrls] = useState<MediaItem[]>([]);
  const [isVerified, setIsVerified] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed loading reviews.");
      setReviews(data.reviews ?? []);
      const prods = (data.products ?? []) as ProductOption[];
      setProducts(prods);
      if (prods.length > 0 && !productId) setProductId(prods[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [allowed, productId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (profile && !allowed) {
    return (
      <AccessDenied
        title="Review Moderation Restricted"
        message="You need the 'Manage Reviews' permission to create or moderate reviews."
      />
    );
  }

  const handleSeedReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!productId) {
      setError("Please select a product first.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          reviewer_name: reviewerName.trim(),
          reviewer_location: reviewerLocation.trim(),
          rating,
          comment: comment.trim(),
          media_urls: mediaUrls,
          is_verified_purchase: isVerified,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish review.");

      setReviews((prev) => [data.review as Review, ...prev]);
      setReviewerName("");
      setReviewerLocation("");
      setRating(5);
      setComment("");
      setMediaUrls([]);
      setIsVerified(true);
      setNotice("Social-proof review published! It renders identically to customer reviews on the storefront.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not seed review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVerified = async (review: Review, next: boolean) => {
    setReviews((prev) =>
      prev.map((r) =>
        r.id === review.id ? { ...r, is_verified_purchase: next } : r
      )
    );
    await fetch(`/api/admin/reviews/${review.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_verified_purchase: next }),
    });
  };

  const handleDelete = async (review: Review) => {
    if (!window.confirm(`Delete review by ${review.reviewer_name}?`)) return;
    const res = await fetch(`/api/admin/reviews/${review.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
    }
  };

  const filteredReviews = reviews.filter((r) => {
    if (filterType === "seeded") return r.is_admin_seeded;
    if (filterType === "customer") return !r.is_admin_seeded;
    return true;
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
          Social Proof Engine
        </p>
        <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
          Seed &amp; Moderate Reviews
        </h1>
        <p className="mt-1 text-sm text-[#6e6a63]">
          Add realistic customer photo &amp; video reviews via ImageKit. They display identically to real customer reviews on product pages.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      {/* Admin Seeded Review Creator */}
      <form
        onSubmit={handleSeedReview}
        className="rounded-3xl border border-[#e6e0d6] bg-white p-6 sm:p-7 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-[#f1ece4] pb-3.5">
          <Plus className="h-5 w-5 text-[#9f5236]" />
          <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
            Create Admin-Seeded Review
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Select Product *
            </label>
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-xl border border-[#dfd8cc] bg-white px-3.5 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
            >
              {products.length === 0 && (
                <option value="">Create a product first</option>
              )}
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} {p.is_live ? "(Live)" : "(Draft)"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Customer Name *
            </label>
            <input
              required
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="e.g., Rahul Sharma"
              className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              City / Location
            </label>
            <input
              value={reviewerLocation}
              onChange={(e) => setReviewerLocation(e.target.value)}
              placeholder="e.g., Mumbai"
              className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Star Rating
            </label>
            <StarRating
              rating={rating}
              size="lg"
              interactive
              onChange={setRating}
            />
          </div>
          <div className="flex items-center justify-between rounded-2xl border border-[#e6e0d6] bg-[#faf8f5] px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[#1a1917]">
                Verified Buyer Badge
              </p>
              <p className="text-[11px] text-[#6e6a63]">
                Display green &ldquo;Verified Buyer&rdquo; checkmark
              </p>
            </div>
            <ToggleSwitch checked={isVerified} onChange={setIsVerified} />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">
            Review Text *
          </label>
          <textarea
            required
            rows={3}
            minLength={5}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write a realistic review covering fabric feel, fit, packaging, or delivery..."
            className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
          />
        </div>

        <MediaUploader
          value={mediaUrls}
          onChange={setMediaUrls}
          folder="/glowmint/reviews"
          maxFiles={8}
          compact
          label="Clothing / Product Photos & Videos (ImageKit)"
          helperText="Upload real-life photos or short try-on videos to boost conversion."
        />

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={submitting || products.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-[#1a1917] px-7 py-3 text-xs font-semibold text-white transition hover:bg-[#9f5236] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Publish Social Proof Review
          </button>
        </div>
      </form>

      {/* Moderation List */}
      <section className="overflow-hidden rounded-3xl border border-[#e6e0d6] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1ece4] px-6 py-4">
          <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
            All Reviews ({filteredReviews.length})
          </h2>
          <div className="flex gap-1.5">
            {(["all", "seeded", "customer"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold capitalize transition",
                  filterType === t
                    ? "bg-[#1a1917] text-white"
                    : "bg-[#f4eee5] text-[#6e6a63] hover:text-[#1a1917]"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-[#6e6a63]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading reviews...
          </div>
        ) : filteredReviews.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-[#6e6a63]">
            No reviews found.
          </p>
        ) : (
          <div className="divide-y divide-[#f1ece4]">
            {filteredReviews.map((r) => {
              const media = normalizeMediaList(r.media_urls);
              return (
                <div
                  key={r.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#1a1917]">
                        {r.reviewer_name}
                      </span>
                      {r.reviewer_location && (
                        <span className="inline-flex items-center gap-0.5 text-xs text-[#6e6a63]">
                          <MapPin className="h-3 w-3" /> {r.reviewer_location}
                        </span>
                      )}
                      <span className="rounded-full bg-[#f4eee5] px-2 py-0.5 text-[10px] font-semibold text-[#6e6a63]">
                        {r.products?.title || "Product"}
                      </span>
                      {r.is_admin_seeded && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Seeded
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <StarRating rating={r.rating} size="sm" />
                      <span className="text-[11px] text-[#8d877c]">
                        {formatDate(r.created_at)}
                      </span>
                    </div>

                    <p className="text-sm text-[#36332e]">{r.comment}</p>

                    {media.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {media.map((m, i) => (
                          <div
                            key={`${m.url}-${i}`}
                            className="relative h-12 w-12 overflow-hidden rounded-lg border border-[#e6e0d6] bg-black"
                          >
                            {m.type === "video" ? (
                              <span className="flex h-full w-full items-center justify-center text-white">
                                <Film className="h-4 w-4" />
                              </span>
                            ) : (
                              <img
                                src={optimizeMediaUrl(m.url, { width: 140 })}
                                alt=""
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-[#6e6a63]">
                        Verified
                      </span>
                      <ToggleSwitch
                        size="sm"
                        checked={Boolean(r.is_verified_purchase)}
                        onChange={(next) => handleToggleVerified(r, next)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(r)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
