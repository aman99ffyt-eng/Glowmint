import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { normalizeMediaList } from "@/lib/utils";

export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  payment_gateway: z.enum([
    "razorpay",
    "cashfree",
    "freepay_phonepe",
    "manual_upi",
  ]),
  payment_reference: z.string().max(120).optional().nullable(),
  shipping_address: z.object({
    full_name: z.string().min(2).max(120),
    phone: z.string().min(8).max(20),
    address_line1: z.string().min(4).max(240),
    address_line2: z.string().max(240).optional(),
    city: z.string().min(2).max(100),
    state: z.string().min(2).max(100),
    pincode: z.string().min(4).max(12),
  }),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ orders: data ?? [] });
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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid order details.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { items, payment_gateway, payment_reference, shipping_address } =
    parsed.data;

  const supabase = await createClient();

  // Confirm selected payment gateway is enabled
  const { data: enabledGateways } = await supabase.rpc(
    "get_enabled_payment_gateways"
  );
  const isGatewayEnabled = (enabledGateways ?? []).some(
    (g: { gateway_code: string }) => g.gateway_code === payment_gateway
  );

  if (!isGatewayEnabled) {
    return NextResponse.json(
      { error: "Selected payment method is currently disabled." },
      { status: 400 }
    );
  }

  // Re-fetch authoritative product prices & stock from database
  const productIds = items.map((i) => i.product_id);
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, title, slug, price, stock, media_urls, is_live")
    .in("id", productIds)
    .eq("is_live", true);

  if (productsError || !products || products.length === 0) {
    return NextResponse.json(
      { error: "One or more products are unavailable." },
      { status: 400 }
    );
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  let totalAmount = 0;
  const orderItems = [];

  for (const reqItem of items) {
    const product = productMap.get(reqItem.product_id);
    if (!product) {
      return NextResponse.json(
        { error: "A product in your cart is no longer available." },
        { status: 400 }
      );
    }
    if (product.stock < reqItem.quantity) {
      return NextResponse.json(
        { error: `Insufficient stock for ${product.title}.` },
        { status: 400 }
      );
    }
    const price = Number(product.price);
    totalAmount += price * reqItem.quantity;
    const media = normalizeMediaList(product.media_urls);
    const firstImage = media.find((m) => m.type === "image")?.url ?? media[0]?.url ?? "";

    orderItems.push({
      product_id: product.id,
      slug: product.slug,
      title: product.title,
      price,
      quantity: reqItem.quantity,
      image_url: firstImage,
    });
  }

  if (payment_gateway === "manual_upi" && !payment_reference?.trim()) {
    return NextResponse.json(
      { error: "Please enter your UPI UTR / Transaction Reference ID." },
      { status: 400 }
    );
  }

  const paymentStatus =
    payment_gateway === "manual_upi" ? "awaiting_verification" : "pending";

  const { data: order, error: insertError } = await supabase
    .from("orders")
    .insert({
      user_id: auth.user.id,
      items: orderItems,
      total_amount: totalAmount,
      payment_gateway,
      payment_status: paymentStatus,
      order_status: "confirmed",
      shipping_address,
      payment_reference: payment_reference?.trim() || null,
    })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // Decrement stock using service role client if available
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const adminClient = createServiceClient();
      for (const reqItem of items) {
        const product = productMap.get(reqItem.product_id)!;
        await adminClient
          .from("products")
          .update({ stock: Math.max(0, product.stock - reqItem.quantity) })
          .eq("id", product.id);
      }
    } catch (stockErr) {
      console.error("Stock decrement warning:", stockErr);
    }
  }

  return NextResponse.json(
    {
      order,
      message:
        payment_gateway === "manual_upi"
          ? "Order placed! Your UPI payment will be verified shortly."
          : "Order created successfully. Complete payment to confirm dispatch.",
    },
    { status: 201 }
  );
}
