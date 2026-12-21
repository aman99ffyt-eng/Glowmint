import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { MediaItem, Profile, StaffPermissions } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isVideoUrl(url: string): boolean {
  const clean = url.split("?")[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg|ogv|avi)$/.test(clean);
}

export function normalizeMediaList(raw: unknown): MediaItem[] {
  if (!Array.isArray(raw)) return [];
  const result: MediaItem[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      result.push({
        url: item.trim(),
        type: isVideoUrl(item.trim()) ? "video" : "image",
      });
    } else if (item && typeof item === "object" && "url" in item) {
      const obj = item as Partial<MediaItem>;
      if (typeof obj.url === "string" && obj.url.trim()) {
        result.push({
          url: obj.url.trim(),
          type:
            obj.type === "video" || isVideoUrl(obj.url) ? "video" : "image",
          name: typeof obj.name === "string" ? obj.name : undefined,
          fileId: typeof obj.fileId === "string" ? obj.fileId : undefined,
        });
      }
    }
  }
  return result;
}

/**
 * Applies ImageKit free CDN transformation parameters to save Vercel image optimization quota.
 */
export function optimizeMediaUrl(
  url: string,
  options: { width?: number; quality?: number } = {}
): string {
  if (!url) return "";
  if (isVideoUrl(url)) return url;
  if (!url.includes("ik.imagekit.io")) return url;

  const { width = 900, quality = 82 } = options;
  const tr = `w-${width},q-${quality},f-auto`;
  const separator = url.includes("?") ? "&" : "?";
  if (url.includes("tr=")) return url;
  return `${url}${separator}tr=${tr}`;
}

export function maskSecret(secret: string): string {
  if (!secret) return "";
  if (secret.length <= 4) return "••••";
  return `${"•".repeat(Math.min(12, secret.length - 4))}${secret.slice(-4)}`;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function hasPermission(
  profile: Profile | null | undefined,
  permission: keyof StaffPermissions
): boolean {
  if (!profile) return false;
  if (profile.role === "super_admin") return true;
  if (profile.role === "staff") {
    return Boolean(profile.permissions?.[permission]);
  }
  return false;
}

export function isAdminOrStaff(profile: Profile | null | undefined): boolean {
  if (!profile) return false;
  return profile.role === "super_admin" || profile.role === "staff";
}

export function getDiscountPercent(
  price: number,
  comparePrice: number | null
): number {
  if (!comparePrice || comparePrice <= price) return 0;
  return Math.round(((comparePrice - price) / comparePrice) * 100);
}

export const GATEWAY_META: Record<
  string,
  { label: string; subtitle: string; badge: string }
> = {
  razorpay: {
    label: "Razorpay",
    subtitle: "UPI, Credit/Debit Cards, NetBanking & Wallets",
    badge: "Instant",
  },
  cashfree: {
    label: "Cashfree Payments",
    subtitle: "Seamless UPI, Cards, EMI & Pay Later",
    badge: "Fast",
  },
  freepay_phonepe: {
    label: "FreePay / PhonePe",
    subtitle: "Direct PhonePe & BHIM UPI Checkout",
    badge: "UPI",
  },
  manual_upi: {
    label: "Manual UPI Transfer",
    subtitle: "Pay to our UPI ID & enter your UTR reference",
    badge: "0% Fee",
  },
};
