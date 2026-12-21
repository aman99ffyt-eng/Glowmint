import { getSessionAndProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatINR, hasPermission } from "@/lib/utils";
import {
  Bars,
  Columns,
  PageTitle,
  Panel,
  StatCard,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";

function buildDaySeries(
  orders: { created_at: string; total_amount: number; order_status: string }[],
  days = 14
) {
  const buckets = new Map<string, { label: string; count: number; value: number }>();
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    buckets.set(key, { label, count: 0, value: 0 });
  }
  for (const o of orders) {
    const key = o.created_at.slice(0, 10);
    const b = buckets.get(key);
    if (b) {
      b.count += 1;
      if (o.order_status !== "cancelled") b.value += Number(o.total_amount || 0);
    }
  }
  return Array.from(buckets.values());
}

export default async function AdminOverviewPage() {
  const { profile } = await getSessionAndProfile();
  if (!profile) return null;

  const isSuperAdmin = profile.role === "super_admin";
  const supabase = await createClient();

  const [
    productsRes,
    liveProductsRes,
    reviewsRes,
    complaintsOpenRes,
    staffRes,
    gatewaysRes,
    ordersRes,
  ] = await Promise.all([
    hasPermission(profile, "can_manage_products")
      ? supabase.from("products").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: 0 }),
    hasPermission(profile, "can_manage_products")
      ? supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("is_live", true)
      : Promise.resolve({ count: 0 }),
    hasPermission(profile, "can_moderate_reviews")
      ? supabase.from("reviews").select("id", { count: "exact", head: true })
      : Promise.resolve({ count: 0 }),
    hasPermission(profile, "can_manage_complaints")
      ? supabase
          .from("complaints")
          .select("id", { count: "exact", head: true })
          .neq("status", "resolved")
      : Promise.resolve({ count: 0 }),
    isSuperAdmin
      ? supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .in("role", ["staff", "super_admin"])
      : Promise.resolve({ count: 0 }),
    isSuperAdmin
      ? supabase
          .from("payment_gateways")
          .select("id", { count: "exact", head: true })
          .eq("is_enabled", true)
      : Promise.resolve({ count: 0 }),
    isSuperAdmin
      ? supabase
          .from("orders")
          .select("id, items, total_amount, payment_status, order_status, created_at")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const orders = (ordersRes.data ?? []) as Array<{
    id: string;
    items: Array<{ title?: string; quantity?: number }>;
    total_amount: number;
    payment_status: string;
    order_status: string;
    created_at: string;
  }>;

  const byStatus: Record<string, number> = {};
  const productCounts = new Map<string, number>();
  let totalValue = 0;
  let paidOnline = 0;

  const todayKey = new Date().toISOString().slice(0, 10);
  const weekCutoff = Date.now() - 7 * 86400_000;
  const monthCutoff = Date.now() - 30 * 86400_000;
  let todayN = 0;
  let weekN = 0;
  let monthN = 0;

  for (const o of orders) {
    byStatus[o.order_status] = (byStatus[o.order_status] ?? 0) + 1;
    if (o.order_status !== "cancelled") {
      totalValue += Number(o.total_amount || 0);
    }
    if (o.payment_status === "paid") paidOnline += 1;

    const ts = new Date(o.created_at).getTime();
    if (o.created_at.slice(0, 10) === todayKey) todayN += 1;
    if (ts >= weekCutoff) weekN += 1;
    if (ts >= monthCutoff) monthN += 1;

    if (Array.isArray(o.items)) {
      for (const item of o.items) {
        if (item?.title) {
          productCounts.set(
            item.title,
            (productCounts.get(item.title) ?? 0) + Number(item.quantity ?? 1)
          );
        }
      }
    }
  }

  const topProducts = Array.from(productCounts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const cancelled = byStatus["cancelled"] ?? 0;
  const confirmed = orders.length - cancelled;
  const confirmRate = orders.length ? Math.round((confirmed / orders.length) * 100) : 0;
  const cancelRate = orders.length ? Math.round((cancelled / orders.length) * 100) : 0;
  const days = buildDaySeries(orders, 14);

  return (
    <div className="space-y-5">
      <PageTitle>Dashboard</PageTitle>

      {/* Sajni-style compact KPI grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {isSuperAdmin && (
          <>
            <StatCard label="Total orders" value={orders.length} href="/admin/orders" />
            <StatCard label="Today's orders" value={todayN} href="/admin/orders" />
            <StatCard label="Pending" value={byStatus["pending"] ?? 0} href="/admin/orders" />
            <StatCard label="Confirmed" value={byStatus["confirmed"] ?? 0} href="/admin/orders" />
            <StatCard label="Processing" value={byStatus["processing"] ?? 0} href="/admin/orders" />
            <StatCard label="Shipped" value={byStatus["shipped"] ?? 0} href="/admin/orders" />
            <StatCard label="Delivered" value={byStatus["delivered"] ?? 0} href="/admin/orders" />
            <StatCard label="Cancelled" value={cancelled} href="/admin/orders" />
            <StatCard label="Total order value" value={formatINR(totalValue)} sub="excl. cancelled" href="/admin/analytics" />
            <StatCard label="Paid online" value={paidOnline} href="/admin/payments" />
          </>
        )}

        {hasPermission(profile, "can_manage_products") && (
          <StatCard
            label="Products (live/total)"
            value={`${liveProductsRes.count ?? 0}/${productsRes.count ?? 0}`}
            href="/admin/products"
          />
        )}

        {hasPermission(profile, "can_moderate_reviews") && (
          <StatCard
            label="Published reviews"
            value={reviewsRes.count ?? 0}
            href="/admin/reviews"
          />
        )}

        {hasPermission(profile, "can_manage_complaints") && (
          <StatCard
            label="Open complaints"
            value={complaintsOpenRes.count ?? 0}
            href="/admin/complaints"
          />
        )}

        {isSuperAdmin && (
          <>
            <StatCard label="Team members" value={staffRes.count ?? 0} href="/admin/staff" />
            <StatCard label="Active gateways" value={`${gatewaysRes.count ?? 0}/4`} href="/admin/payments" />
          </>
        )}
      </div>

      {isSuperAdmin && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Orders today" value={todayN} />
            <StatCard label="Orders last 7 days" value={weekN} />
            <StatCard label="Orders this month" value={monthN} />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Orders – last 14 days">
              <Columns data={days.map((d) => ({ label: d.label, value: d.count }))} />
            </Panel>
            <Panel title="Order value – last 14 days">
              <Columns
                data={days.map((d) => ({ label: d.label, value: d.value }))}
                format={(v) => `₹${Math.round(v)}`}
              />
            </Panel>
            <Panel title="Most ordered products">
              <Bars data={topProducts} format={(v) => `${v} pcs`} />
            </Panel>
            <Panel title="Rates">
              <Bars
                data={[
                  { label: "Confirmation rate (of all orders)", value: confirmRate },
                  { label: "Cancellation rate (of all orders)", value: cancelRate },
                ]}
                format={(v) => `${v}%`}
              />
              <p className="text-xs text-muted-foreground">
                Based on {orders.length} real order{orders.length === 1 ? "" : "s"}.
              </p>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
