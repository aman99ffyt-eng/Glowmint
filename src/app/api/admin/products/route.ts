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

const productSchema = z.object({
  title: z.string().min(2).max(160),
  slug: z.string().min(2).max(180).optional(),
  description: z.string().max(5000).optional().default(""),
  category: z.string().min(1).max(80).optional().default("Apparel"),
  price: z.number().min(0),
  compare_price: z.number().min(0).nullable().optional(),
  stock: z.number().int().min(0).default(0),
  media_urls: z.array(mediaItemSchema).default([]),
  is_live: z.boolean().default(false),
});

export async function GET() {
  const auth = await requirePermission("can_manage_products");
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data ?? [] });
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission("can_manage_products");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product data.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const finalSlug = slugify(parsed.data.slug || parsed.data.title);
  if (!finalSlug) {
    return NextResponse.json(
      { error: "Unable to generate a valid slug." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .insert({
      title: parsed.data.title.trim(),
      slug: finalSlug,
      description: parsed.data.description,
      category: parsed.data.category.trim(),
      price: parsed.data.price,
      compare_price: parsed.data.compare_price ?? null,
      stock: parsed.data.stock,
      media_urls: parsed.data.media_urls,
      is_live: parsed.data.is_live,
    })
    .select("*")
    .single();

  if (error) {
    const status = error.code === "23505" ? 409 : 500;
    return NextResponse.json(
      {
        error:
          error.code === "23505"
            ? "A product with this slug already exists."
            : error.message,
      },
      { status }
    );
  }

  return NextResponse.json({ product: data }, { status: 201 });
}
