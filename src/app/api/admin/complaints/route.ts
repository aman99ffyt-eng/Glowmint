import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePermission("can_manage_complaints");
  if (!auth.ok) return auth.response;

  const supabase = await createClient();

  const [complaintsRes, staffRes] = await Promise.all([
    supabase
      .from("complaints")
      .select(
        `*,
        orders(id, total_amount, order_status, created_at),
        customer:profiles!complaints_user_id_fkey(full_name, email, phone),
        assigned_staff:profiles!complaints_assigned_staff_id_fkey(id, full_name, email, role)`
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, full_name, email, role, permissions")
      .in("role", ["super_admin", "staff"])
      .order("full_name", { ascending: true }),
  ]);

  if (complaintsRes.error) {
    return NextResponse.json(
      { error: complaintsRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    complaints: complaintsRes.data ?? [],
    staff: staffRes.data ?? [],
  });
}
