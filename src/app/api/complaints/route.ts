import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const complaintSchema = z.object({
  order_id: z.string().uuid(),
  subject: z.string().min(3).max(160),
  description: z.string().min(10).max(2000),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("complaints")
    .select("*, orders(id, total_amount, order_status, created_at)")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ complaints: data ?? [] });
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

  const parsed = complaintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a valid subject and detailed description." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id")
    .eq("id", parsed.data.order_id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: "Order not found or does not belong to your account." },
      { status: 404 }
    );
  }

  const { data, error } = await supabase
    .from("complaints")
    .insert({
      order_id: parsed.data.order_id,
      user_id: auth.user.id,
      subject: parsed.data.subject.trim(),
      description: parsed.data.description.trim(),
      status: "pending",
    })
    .select("*, orders(id, total_amount, order_status, created_at)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ complaint: data }, { status: 201 });
}
