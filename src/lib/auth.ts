import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { hasPermission, isSupabaseConfigured } from "@/lib/utils";
import type { Profile, StaffPermissions } from "@/types/database";

export async function getSessionAndProfile(): Promise<{
  user: { id: string; email?: string | null; phone?: string | null } | null;
  profile: Profile | null;
}> {
  if (!isSupabaseConfigured()) {
    return { user: null, profile: null };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    user: { id: user.id, email: user.email, phone: user.phone },
    profile: (profile as Profile) ?? null,
  };
}

export type AuthGuardResult =
  | { ok: true; user: { id: string; email?: string | null; phone?: string | null }; profile: Profile }
  | { ok: false; response: NextResponse };

export async function requireAuth(): Promise<AuthGuardResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase is not configured. Add Supabase env vars to .env.local." },
        { status: 503 }
      ),
    };
  }

  const { user, profile } = await getSessionAndProfile();

  if (!user || !profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  return { ok: true, user, profile };
}

export async function requireSuperAdmin(): Promise<AuthGuardResult> {
  const result = await requireAuth();
  if (!result.ok) return result;

  if (result.profile.role !== "super_admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: Super Admin access required." },
        { status: 403 }
      ),
    };
  }

  return result;
}

export async function requirePermission(
  permission: keyof StaffPermissions
): Promise<AuthGuardResult> {
  const result = await requireAuth();
  if (!result.ok) return result;

  if (!hasPermission(result.profile, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Forbidden: Missing required permission (${permission}).` },
        { status: 403 }
      ),
    };
  }

  return result;
}

export async function requireStaffOrAdmin(): Promise<AuthGuardResult> {
  const result = await requireAuth();
  if (!result.ok) return result;

  if (result.profile.role !== "super_admin" && result.profile.role !== "staff") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: Staff or Admin access required." },
        { status: 403 }
      ),
    };
  }

  return result;
}

export function getAdminOrUserClient() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return createServiceClient();
  }
  return null;
}
