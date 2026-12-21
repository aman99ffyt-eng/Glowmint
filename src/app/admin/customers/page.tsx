import { getSessionAndProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/admin/AccessDenied";
import { Empty, PageTitle, Pill } from "@/components/admin/ui";
import { formatDate, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const { profile } = await getSessionAndProfile();
  if (!profile || profile.role !== "super_admin") {
    return (
      <AccessDenied
        title="Super Admin Only"
        message="Only Super Admins can view the customer directory."
      />
    );
  }

  const supabase = await createClient();
  const [profilesRes, ordersRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, phone, role, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("user_id, total_amount, order_status"),
  ]);

  const customers = profilesRes.data ?? [];
  const orders = ordersRes.data ?? [];

  const statsMap = new Map<string, { count: number; total: number }>();
  for (const o of orders) {
    const cur = statsMap.get(o.user_id) ?? { count: 0, total: 0 };
    cur.count += 1;
    if (o.order_status !== "cancelled") cur.total += Number(o.total_amount || 0);
    statsMap.set(o.user_id, cur);
  }

  return (
    <div className="space-y-4">
      <PageTitle>Customers ({customers.length})</PageTitle>

      {customers.length === 0 ? (
        <Empty>No signed-up customers yet.</Empty>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-background">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((c) => {
                  const st = statsMap.get(c.id) ?? { count: 0, total: 0 };
                  return (
                    <tr key={c.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium text-foreground">
                        {c.full_name || "Customer"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {c.email || c.phone || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Pill
                          value={c.role}
                          tone={
                            c.role === "super_admin"
                              ? "info"
                              : c.role === "staff"
                                ? "warn"
                                : "muted"
                          }
                        />
                      </td>
                      <td className="px-4 py-3 font-medium">{st.count}</td>
                      <td className="px-4 py-3 font-medium">
                        {formatINR(st.total)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatDate(c.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
