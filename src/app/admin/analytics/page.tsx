"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { AccessDenied } from "@/components/admin/AccessDenied";
import {
  Bars,
  Columns,
  Loading,
  PageTitle,
  Panel,
  StatCard,
} from "@/components/admin/ui";
import type { Order } from "@/types/database";
import { cn, formatINR } from "@/lib/utils";

type Mode = "day" | "week" | "month";

export default function AdminAnalyticsPage() {
  const { profile } = useAuth();
  const isSuperAdmin = profile?.role === "super_admin";

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("day");

  useEffect(() => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    fetch("/api/admin/orders", { cache: "no-store" })
      .then((res) => res.json())
      .then((d) => setOrders(d.orders ?? []))
      .finally(() => setLoading(false));
  }, [isSuperAdmin]);

  const stats = useMemo(() => {
    const byStatus: Record<string, number> = {};
    const productCounts = new Map<string, number>();
    let value = 0;
    let paid = 0;
    for (const o of orders) {
      byStatus[o.order_status] = (byStatus[o.order_status] ?? 0) + 1;
      if (o.order_status !== "cancelled") value += Number(o.total_amount || 0);
      if (o.payment_status === "paid") paid += 1;
      for (const item of o.items ?? []) {
        if (item?.title) {
          productCounts.set(
            item.title,
            (productCounts.get(item.title) ?? 0) + Number(item.quantity ?? 1)
          );
        }
      }
    }
    const cancelled = byStatus["cancelled"] ?? 0;
    const validCount = orders.length - cancelled;
    return {
      total: orders.length,
      value,
      avg: validCount > 0 ? value / validCount : 0,
      paid,
      cancelled,
      confirmRate: orders.length
        ? Math.round((validCount / orders.length) * 100)
        : 0,
      cancelRate: orders.length
        ? Math.round((cancelled / orders.length) * 100)
        : 0,
      byStatus,
      topProducts: Array.from(productCounts.entries())
        .map(([label, v]) => ({ label, value: v }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6),
    };
  }, [orders]);

  const seriesData = useMemo(() => {
    const count = mode === "day" ? 14 : mode === "week" ? 8 : 6;
    const buckets: { key: string; label: string; count: number; value: number }[] = [];
    const now = new Date();

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now);
      if (mode === "day") {
        d.setDate(now.getDate() - i);
        buckets.push({
          key: d.toISOString().slice(0, 10),
          label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
          count: 0,
          value: 0,
        });
      } else if (mode === "week") {
        d.setDate(now.getDate() - i * 7);
        const start = d.toISOString().slice(0, 10);
        buckets.push({
          key: start,
          label: `W-${i === 0 ? "Now" : i}`,
          count: 0,
          value: 0,
        });
      } else {
        d.setMonth(now.getMonth() - i);
        buckets.push({
          key: d.toISOString().slice(0, 7),
          label: d.toLocaleDateString("en-IN", { month: "short" }),
          count: 0,
          value: 0,
        });
      }
    }

    for (const o of orders) {
      if (mode === "day") {
        const b = buckets.find((x) => x.key === o.created_at.slice(0, 10));
        if (b) {
          b.count += 1;
          if (o.order_status !== "cancelled") b.value += Number(o.total_amount || 0);
        }
      } else if (mode === "month") {
        const b = buckets.find((x) => x.key === o.created_at.slice(0, 7));
        if (b) {
          b.count += 1;
          if (o.order_status !== "cancelled") b.value += Number(o.total_amount || 0);
        }
      } else {
        const diffDays = Math.floor(
          (now.getTime() - new Date(o.created_at).getTime()) / 86400_000
        );
        const idx = buckets.length - 1 - Math.floor(diffDays / 7);
        if (idx >= 0 && idx < buckets.length) {
          buckets[idx].count += 1;
          if (o.order_status !== "cancelled")
            buckets[idx].value += Number(o.total_amount || 0);
        }
      }
    }

    return buckets;
  }, [orders, mode]);

  if (profile && !isSuperAdmin) {
    return (
      <AccessDenied
        title="Super Admin Only"
        message="Analytics reports are available only to Super Admins."
      />
    );
  }

  if (loading) return <Loading />;

  return (
    <div className="space-y-5">
      <PageTitle>Analytics</PageTitle>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <StatCard label="Total orders" value={stats.total} />
        <StatCard
          label="Order value"
          value={formatINR(stats.value)}
          sub="excl. cancelled"
        />
        <StatCard label="Average order" value={formatINR(Math.round(stats.avg))} />
        <StatCard label="Confirmation rate" value={`${stats.confirmRate}%`} />
        <StatCard
          label="Cancellation rate"
          value={`${stats.cancelRate}%`}
          sub={`${stats.cancelled} cancelled`}
        />
        <StatCard label="Delivered" value={stats.byStatus["delivered"] ?? 0} />
        <StatCard label="Paid online" value={stats.paid} />
        <StatCard
          label="Pending"
          value={stats.byStatus["pending"] ?? 0}
        />
      </div>

      <div className="flex gap-2">
        {(["day", "week", "month"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition",
              mode === m
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:border-primary/40"
            )}
          >
            Per {m}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={`Orders per ${mode}`}>
          <Columns
            data={seriesData.map((d) => ({ label: d.label, value: d.count }))}
          />
        </Panel>
        <Panel title={`Order value per ${mode}`}>
          <Columns
            data={seriesData.map((d) => ({ label: d.label, value: d.value }))}
            format={(v) => `₹${Math.round(v)}`}
          />
        </Panel>
        <Panel title="Most ordered products">
          <Bars data={stats.topProducts} format={(v) => `${v} pcs`} />
        </Panel>
        <Panel title="Orders by status">
          <Bars
            data={Object.entries(stats.byStatus).map(([label, value]) => ({
              label: label.replace(/_/g, " ").toLowerCase(),
              value,
            }))}
          />
        </Panel>
      </div>
    </div>
  );
}
