import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PERMISSIONS } from "@/types/database";

export const dynamic = "force-dynamic";

const patchStaffSchema = z.object({
  role: z.enum(["staff", "customer"]).optional(),
  permissions: z
    .object({
      can_manage_complaints: z.boolean(),
      can_manage_products: z.boolean(),
      can_moderate_reviews: z.boolean(),
    })
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "You cannot modify your own Super Admin role here." },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = patchStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: target } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", id)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (target.role === "super_admin") {
    return NextResponse.json(
      { error: "Cannot downgrade another Super Admin." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.role === "customer") {
    updates.permissions = DEFAULT_PERMISSIONS;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile: data });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const type = request.nextUrl.searchParams.get("type") || "invite";
  const supabase = await createClient();

  if (type === "invite") {
    const { error } = await supabase
      .from("staff_invites")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ deleted: true });
  }

  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Cannot demote yourself." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("profiles")
    .update({ role: "customer", permissions: DEFAULT_PERMISSIONS })
    .eq("id", id)
    .neq("role", "super_admin");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ demoted: true });
}
