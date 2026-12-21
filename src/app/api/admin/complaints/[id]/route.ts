import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const patchComplaintSchema = z.object({
  status: z.enum(["pending", "working", "resolved"]).optional(),
  assigned_staff_id: z.string().uuid().nullable().optional(),
  admin_notes: z.string().max(3000).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission("can_manage_complaints");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = patchComplaintSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid complaint update payload." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("complaints")
    .update(parsed.data)
    .eq("id", id)
    .select(
      `*,
      orders(id, total_amount, order_status, created_at),
      customer:profiles!complaints_user_id_fkey(full_name, email, phone),
      assigned_staff:profiles!complaints_assigned_staff_id_fkey(id, full_name, email, role)`
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ complaint: data });
}
