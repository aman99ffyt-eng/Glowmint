import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

const mediaItemSchema = z.object({
  url: z.string().min(1).refine((v) => v.startsWith("https://") || v.startsWith("http://") || v.startsWith("/"), "Invalid media URL"),
  type: z.enum(["image", "video"]),
  name: z.string().optional(),
  fileId: z.string().optional(),
});

const patchProductSchema = z.object({
  title: z.string().min(2).max(160).optional(),
  slug: z.string().min(2).max(180).optional(),
  description: z.string().max(5000).optional(),
  category: z.string().min(1).max(80).optional(),
  price: z.number().min(0).optional(),
  compare_price: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).optional(),
  media_urls: z.array(mediaItemSchema).optional(),
  is_live: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission("can_manage_products");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update data.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = { ...parsed.data };
  if (typeof updates.title === "string") {
    updates.title = updates.title.trim();
  }
  if (typeof updates.slug === "string") {
    updates.slug = slugify(updates.slug);
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    const status = error.code === "23505" ? 409 : 500;
    return NextResponse.json(
      {
        error:
          error.code === "23505"
            ? "Another product already uses this slug."
            : error.message,
      },
      { status }
    );
  }

  return NextResponse.json({ product: data });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission("can_manage_products");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}
