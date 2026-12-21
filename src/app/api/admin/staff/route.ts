import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const permissionsSchema = z.object({
  can_manage_complaints: z.boolean().default(false),
  can_manage_products: z.boolean().default(false),
  can_moderate_reviews: z.boolean().default(false),
});

const addStaffSchema = z
  .object({
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().min(8).max(20).optional().or(z.literal("")),
    full_name: z.string().max(120).optional().default(""),
    permissions: permissionsSchema,
  })
  .refine((v) => Boolean(v.email?.trim() || v.phone?.trim()), {
    message: "Please provide either an email address or phone number.",
  });

export async function GET() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const [profilesRes, invitesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase
      .from("staff_invites")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  if (profilesRes.error) {
    return NextResponse.json(
      { error: profilesRes.error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    profiles: profilesRes.data ?? [],
    invites: invitesRes.data ?? [],
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = addStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Provide a valid email or phone number.",
      },
      { status: 400 }
    );
  }

  const email = parsed.data.email?.trim().toLowerCase() || null;
  const phone = parsed.data.phone?.trim() || null;
  const fullName = parsed.data.full_name.trim();
  const { permissions } = parsed.data;

  const supabase = await createClient();

  // Check if a profile already exists for this email or phone
  let existingQuery = supabase.from("profiles").select("*");
  if (email && phone) {
    existingQuery = existingQuery.or(`email.eq.${email},phone.eq.${phone}`);
  } else if (email) {
    existingQuery = existingQuery.eq("email", email);
  } else if (phone) {
    existingQuery = existingQuery.eq("phone", phone);
  }

  const { data: existingMatches } = await existingQuery.limit(1);
  const existing = existingMatches?.[0];

  if (existing) {
    if (existing.role === "super_admin") {
      return NextResponse.json(
        { error: "This user is already a Super Admin." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("profiles")
      .update({
        role: "staff",
        permissions,
        full_name: fullName || existing.full_name,
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      mode: "promoted",
      profile: updated,
      message: "Existing user promoted to Staff with selected permissions.",
    });
  }

  // Otherwise save a pending staff invite — DB trigger auto-applies role on signup!
  const { data: invite, error: inviteError } = await supabase
    .from("staff_invites")
    .insert({
      email,
      phone,
      full_name: fullName,
      permissions,
      invited_by: auth.user.id,
    })
    .select("*")
    .single();

  if (inviteError) {
    const status = inviteError.code === "23505" ? 409 : 500;
    return NextResponse.json(
      {
        error:
          inviteError.code === "23505"
            ? "A pending staff invite already exists for that email or phone."
            : inviteError.message,
      },
      { status }
    );
  }

  return NextResponse.json(
    {
      mode: "invited",
      invite,
      message:
        "Staff invite created! They will automatically receive Staff access when they sign in.",
    },
    { status: 201 }
  );
}
