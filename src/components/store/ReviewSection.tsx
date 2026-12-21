"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Star,
} from "lucide-react";
import type { MediaItem, Review } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { StarRating } from "@/components/ui/StarRating";
import { MediaUploader } from "@/components/ui/MediaUploader";
import { MediaLightbox } from "@/components/ui/MediaLightbox";
import { cn, formatDate, normalizeMediaList, optimizeMediaUrl } from "@/lib/utils";

interface ReviewSectionProps {
  productId: string;
  productTitle: string;
  initialReviews: Review[];
}

export function ReviewSection({
  productId,
  productTitle,
  initialReviews,
}: ReviewSectionProps) {
  const { user, profile, openAuthModal } = useAuth();
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [filter, setFilter] = useState<"all" | "media" | 5 | 4 | 3>("all");
  const [showForm, setShowForm] = useState(false);

  // Lightbox state
  const [lightboxMedia, setLightboxMedia] = useState<MediaItem[]>([]);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Form state
  const [rating, setRating] = useState(5);
  const [name, setName] = useState(profile?.full_name || "");
  const [location, setLocation] = useState("");
  const [comment, setComment] = useState("");
  const [mediaUrls, setMediaUrls] = useState<MediaItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const stats = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } as Record<number, number>;
    let sum = 0;
    let mediaCount = 0;
    for (const r of reviews) {
      counts[r.rating] = (counts[r.rating] || 0) + 1;
      sum += r.rating;
      if (normalizeMediaList(r.media_urls).length > 0) mediaCount += 1;
    }
    return {
      total: reviews.length,
      avg: reviews.length > 0 ? sum / reviews.length : 0,
      counts,
      mediaCount,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (filter === "all") return reviews;
    if (filter === "media") {
      return reviews.filter((r) => normalizeMediaList(r.media_urls).length > 0);
    }
    return reviews.filter((r) => r.rating === filter);
  }, [reviews, filter]);

  const handleOpenWriteForm = () => {
    if (!user) {
      openAuthModal();
      return;
    }
    if (!name && profile?.full_name) setName(profile.full_name);
    setShowForm((s) => !s);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!user) {
      openAuthModal();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          reviewer_name: name.trim(),
          reviewer_location: location.trim(),
          rating,
          comment: comment.trim(),
          media_urls: mediaUrls,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to post review.");

      setReviews((prev) => [data.review as Review, ...prev]);
      setComment("");
      setLocation("");
      setRating(5);
      setMediaUrls([]);
      setShowForm(false);
      setSuccess("Thank you! Your review has been published.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="product-reviews"
      className="border-t border-[#e6e0d6] bg-white py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Summary Column */}
          <div className="lg:col-span-4 space-y-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
                Customer Social Proof
              </p>
              <h2 className="font-display mt-1 text-3xl font-semibold text-[#1a1917] sm:text-4xl">
                Verified Reviews
              </h2>
            </div>

            <div className="rounded-3xl border border-[#e6e0d6] bg-[#faf8f5] p-6">
              <div className="flex items-end gap-3">
                <span className="font-display text-5xl font-bold text-[#1a1917]">
                  {stats.total > 0 ? stats.avg.toFixed(1) : "—"}
                </span>
                <div className="pb-1.5">
                  <StarRating rating={stats.avg} size="md" />
                  <p className="mt-1 text-xs text-[#6e6a63]">
                    Based on {stats.total} review{stats.total === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = stats.counts[star] || 0;
                  const pct =
                    stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2.5 text-xs">
                      <span className="flex w-8 items-center gap-0.5 font-medium text-[#1a1917]">
                        {star}
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e6e0d6]">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[#6e6a63]">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleOpenWriteForm}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#1a1917] py-3 text-xs font-semibold text-white transition hover:bg-[#9f5236]"
              >
                <MessageSquarePlus className="h-4 w-4" />
                {user ? "Write a Review" : "Sign In to Write a Review"}
              </button>
            </div>
          </div>

          {/* Reviews List & Form Column */}
          <div className="lg:col-span-8 space-y-6">
            {success && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {success}
              </div>
            )}

            {showForm && (
              <form
                onSubmit={handleSubmit}
                className="animate-fade-in space-y-4 rounded-3xl border border-[#e6e0d6] bg-[#faf8f5] p-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-semibold text-[#1a1917]">
                    Review {productTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="text-xs font-medium text-[#6e6a63] hover:text-[#1a1917]"
                  >
                    Cancel
                  </button>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1a1917]">
                    Your Rating
                  </label>
                  <StarRating
                    rating={rating}
                    size="lg"
                    interactive
                    onChange={setRating}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1a1917]">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="e.g., Rahul Sharma"
                      className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#1a1917]">
                      City / Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Mumbai"
                      className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1a1917]">
                    Your Experience
                  </label>
                  <textarea
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                    minLength={5}
                    placeholder="Share how the fit, fabric, and delivery felt..."
                    className="w-full rounded-xl border border-[#dfd8cc] bg-white px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
                  />
                </div>

                <MediaUploader
                  value={mediaUrls}
                  onChange={setMediaUrls}
                  folder="/glowmint/reviews"
                  maxFiles={6}
                  compact
                  label="Add Photos or Videos (Optional)"
                  helperText="Show how it looks in real life — uploaded securely to ImageKit."
                />

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1a1917] px-7 py-2.5 text-sm font-semibold text-white transition hover:bg-[#9f5236] disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Publish Review
                  </button>
                </div>
              </form>
            )}

            {/* Filters */}
            {reviews.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "all", label: `All (${reviews.length})` },
                    {
                      key: "media",
                      label: `With Photos / Videos (${stats.mediaCount})`,
                    },
                    { key: 5, label: "5 ★" },
                    { key: 4, label: "4 ★" },
                    { key: 3, label: "3 ★" },
                  ] as const
                ).map((chip) => (
                  <button
                    key={String(chip.key)}
                    type="button"
                    onClick={() => setFilter(chip.key)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                      filter === chip.key
                        ? "bg-[#1a1917] text-white"
                        : "border border-[#e0d9cd] bg-[#faf8f5] text-[#6e6a63] hover:text-[#1a1917]"
                    )}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* Review Cards */}
            {filteredReviews.length === 0 ? (
              <div className="rounded-2xl border border-[#e6e0d6] bg-[#faf8f5] px-6 py-12 text-center">
                <p className="font-display text-2xl font-medium text-[#1a1917]">
                  {reviews.length === 0
                    ? "No reviews yet"
                    : "No reviews match this filter"}
                </p>
                <p className="mt-1 text-sm text-[#6e6a63]">
                  Share your photos, videos, and feedback with fellow shoppers.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReviews.map((review) => {
                  const reviewMedia = normalizeMediaList(review.media_urls);
                  return (
                    <article
                      key={review.id}
                      className="rounded-2xl border border-[#e6e0d6] bg-[#faf8f5]/50 p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#1a1917]">
                              {review.reviewer_name}
                            </span>
                            {review.reviewer_location && (
                              <span className="inline-flex items-center gap-0.5 text-xs text-[#6e6a63]">
                                • <MapPin className="h-3 w-3" />
                                {review.reviewer_location}
                              </span>
                            )}
                            {review.is_verified_purchase && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#1e6b52]">
                                <CheckCircle2 className="h-3 w-3" /> Verified
                                Buyer
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2">
                            <StarRating rating={review.rating} size="sm" />
                            <span className="text-[11px] text-[#8d877c]">
                              {formatDate(review.created_at)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3.5 text-sm leading-relaxed text-[#36332e]">
                        {review.comment}
                      </p>

                      {reviewMedia.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2.5">
                          {reviewMedia.map((media, idx) => (
                            <button
                              key={`${media.url}-${idx}`}
                              type="button"
                              onClick={() => {
                                setLightboxMedia(reviewMedia);
                                setLightboxIdx(idx);
                              }}
                              className="group relative h-20 w-20 overflow-hidden rounded-xl border border-[#e0d9cd] bg-black transition hover:scale-105"
                            >
                              {media.type === "video" ? (
                                <>
                                  <video
                                    src={media.url}
                                    muted
                                    playsInline
                                    className="h-full w-full object-cover opacity-90"
                                  />
                                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                                    <Film className="h-5 w-5" />
                                  </span>
                                </>
                              ) : (
                                <img
                                  src={optimizeMediaUrl(media.url, { width: 240 })}
                                  alt="Customer review photo"
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <MediaLightbox
        items={lightboxMedia}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={(idx) => setLightboxIdx(idx)}
      />
    </section>
  );
}
