import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { maskSecret } from "@/lib/utils";

export const dynamic = "force-dynamic";

const gatewayUpdateSchema = z.object({
  gateway_code: z.enum([
    "razorpay",
    "cashfree",
    "freepay_phonepe",
    "manual_upi",
  ]),
  display_name: z.string().min(2).max(120).optional(),
  api_key: z.string().max(300).optional(),
  secret_key: z.string().max(300).optional(),
  is_enabled: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payment_gateways")
    .select("*")
    .order("gateway_code", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const orderMap: Record<string, number> = {
    razorpay: 1,
    cashfree: 2,
    freepay_phonepe: 3,
    manual_upi: 4,
  };

  // Never send raw secret_key to browser — return masked preview only
  const sanitized = (data ?? [])
    .map((gw) => ({
      id: gw.id,
      gateway_code: gw.gateway_code,
      display_name: gw.display_name,
      api_key: gw.api_key || "",
      secret_key_masked: maskSecret(gw.secret_key || ""),
      has_secret_key: Boolean(gw.secret_key),
      is_enabled: Boolean(gw.is_enabled),
      updated_at: gw.updated_at,
    }))
    .sort(
      (a, b) => (orderMap[a.gateway_code] ?? 9) - (orderMap[b.gateway_code] ?? 9)
    );

  return NextResponse.json({ gateways: sanitized });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = gatewayUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payment gateway settings." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.display_name !== undefined) {
    updates.display_name = parsed.data.display_name.trim();
  }
  if (parsed.data.api_key !== undefined) {
    updates.api_key = parsed.data.api_key.trim();
  }
  if (parsed.data.is_enabled !== undefined) {
    updates.is_enabled = parsed.data.is_enabled;
  }
  // Only overwrite secret_key when user explicitly enters a new non-empty unmasked value
  if (
    parsed.data.secret_key !== undefined &&
    parsed.data.secret_key.trim() !== "" &&
    !parsed.data.secret_key.includes("•")
  ) {
    updates.secret_key = parsed.data.secret_key.trim();
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payment_gateways")
    .update(updates)
    .eq("gateway_code", parsed.data.gateway_code)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    gateway: {
      id: data.id,
      gateway_code: data.gateway_code,
      display_name: data.display_name,
      api_key: data.api_key || "",
      secret_key_masked: maskSecret(data.secret_key || ""),
      has_secret_key: Boolean(data.secret_key),
      is_enabled: Boolean(data.is_enabled),
      updated_at: data.updated_at,
    },
  });
}
