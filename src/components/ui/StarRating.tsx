"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  onChange?: (rating: number) => void;
  className?: string;
}

export function StarRating({
  rating,
  size = "sm",
  interactive = false,
  onChange,
  className,
}: StarRatingProps) {
  const sizeClass =
    size === "lg" ? "w-6 h-6" : size === "md" ? "w-4.5 h-4.5" : "w-3.5 h-3.5";

  return (
    <div className={cn("inline-flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(rating);
        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange?.(star)}
              className="p-0.5 transition-transform hover:scale-110 focus:outline-none"
              aria-label={`Rate ${star} stars`}
            >
              <Star
                className={cn(
                  sizeClass,
                  filled
                    ? "fill-amber-500 text-amber-500"
                    : "fill-transparent text-[#d1c9bd] hover:text-amber-400"
                )}
              />
            </button>
          );
        }
        return (
          <Star
            key={star}
            className={cn(
              sizeClass,
              filled
                ? "fill-amber-500 text-amber-500"
                : "fill-[#ebe5db] text-[#ebe5db]"
            )}
          />
        );
      })}
    </div>
  );
}
