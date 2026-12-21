import { redirect } from "next/navigation";
import { getSessionAndProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/utils";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AccessDenied } from "@/components/admin/AccessDenied";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
        <AccessDenied
          title="Supabase Not Configured"
          message="Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
        />
      </div>
    );
  }

  const { user, profile } = await getSessionAndProfile();

  if (!user) {
    redirect("/?login=1&next=/admin");
  }

  if (!profile || profile.role === "customer") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
        <AccessDenied
          title="403 — Admin Access Only"
          message="This account doesn't have admin or staff access."
        />
      </div>
    );
  }

  return <AdminSidebar profile={profile}>{children}</AdminSidebar>;
}
