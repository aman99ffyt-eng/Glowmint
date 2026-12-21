import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const mediaItemSchema = z.object({
  url: z.string().min(1).refine((v) => v.startsWith("https://") || v.startsWith("http://") || v.startsWith("/"), "Invalid media URL"),
  type: z.enum(["image", "video"]),
  name: z.string().optional(),
  fileId: z.string().optional(),
});

const seededReviewSchema = z.object({
  product_id: z.string().uuid(),
  reviewer_name: z.string().min(2).max(100),
  reviewer_location: z.string().max(100).optional().default(""),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5).max(2000),
  media_urls: z.array(mediaItemSchema).max(8).optional().default([]),
  is_verified_purchase: z.boolean().default(true),
});

export async function GET() {
  const auth = await requirePermission("can_moderate_reviews");
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const [reviewsRes, productsRes] = await Promise.all([
    supabase
      .from("reviews")
      .select("*, products(id, title, slug)")
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("id, title, slug, is_live")
      .order("title", { ascending: true }),
  ]);

  if (reviewsRes.error) {
    return NextResponse.json(
      { error: reviewsRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    reviews: reviewsRes.data ?? [],
    products: productsRes.data ?? [],
  });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission("can_moderate_reviews");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = seededReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reviews")
    .insert({
      product_id: parsed.data.product_id,
      user_id: null,
      reviewer_name: parsed.data.reviewer_name.trim(),
      reviewer_location: parsed.data.reviewer_location.trim(),
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim(),
      media_urls: parsed.data.media_urls,
      is_verified_purchase: parsed.data.is_verified_purchase,
      is_admin_seeded: true,
    })
    .select("*, products(id, title, slug)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ review: data }, { status: 201 });
}
