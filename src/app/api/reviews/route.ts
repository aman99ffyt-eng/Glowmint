import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const mediaItemSchema = z.object({
  url: z.string().min(1).refine((v) => v.startsWith("https://") || v.startsWith("http://") || v.startsWith("/"), "Invalid media URL"),
  type: z.enum(["image", "video"]),
  name: z.string().optional(),
  fileId: z.string().optional(),
});

const createReviewSchema = z.object({
  product_id: z.string().uuid(),
  reviewer_name: z.string().min(2).max(100),
  reviewer_location: z.string().max(100).optional().default(""),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(5).max(2000),
  media_urls: z.array(mediaItemSchema).max(6).optional().default([]),
});

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("product_id");
  const supabase = await createClient();

  let query = supabase
    .from("reviews")
    .select("*")
    .order("created_at", { ascending: false });

  if (productId) {
    query = query.eq("product_id", productId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reviews: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review details.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  // Check if customer has purchased this product
  const { data: orders } = await supabase
    .from("orders")
    .select("items")
    .eq("user_id", auth.user.id);

  const hasPurchased = (orders ?? []).some((order) =>
    Array.isArray(order.items) &&
    order.items.some(
      (item: { product_id?: string }) =>
        item?.product_id === parsed.data.product_id
    )
  );

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      product_id: parsed.data.product_id,
      user_id: auth.user.id,
      reviewer_name: parsed.data.reviewer_name.trim(),
      reviewer_location: parsed.data.reviewer_location.trim(),
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim(),
      media_urls: parsed.data.media_urls,
      is_verified_purchase: hasPurchased,
      is_admin_seeded: false,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ review: data }, { status: 201 });
}
