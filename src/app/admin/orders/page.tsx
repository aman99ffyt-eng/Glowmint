"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import type { Order, OrderStatus, PaymentStatus } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { AccessDenied } from "@/components/admin/AccessDenied";
import { formatDate, formatINR, GATEWAY_META } from "@/lib/utils";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "awaiting_verification",
  "paid",
  "failed",
  "refunded",
];

export default function AdminOrdersPage() {
  const { profile } = useAuth();
  const isSuperAdmin = profile?.role === "super_admin";

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!isSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed loading orders.");
      setOrders(data.orders ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (profile && !isSuperAdmin) {
    return (
      <AccessDenied
        title="Super Admin Only"
        message="Only Super Admins can view and update customer order and payment statuses."
      />
    );
  }

  const updateOrder = async (
    id: string,
    patch: { order_status?: OrderStatus; payment_status?: PaymentStatus }
  ) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      loadOrders();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
          Fulfillment
        </p>
        <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
          All Orders
        </h1>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-[#e6e0d6] bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#6e6a63]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-[#6e6a63]">
            No orders placed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#faf8f5] uppercase tracking-wider text-[#6e6a63]">
                <tr>
                  <th className="px-5 py-3">Order &amp; Date</th>
                  <th className="px-5 py-3">Customer &amp; City</th>
                  <th className="px-5 py-3">Gateway / UTR</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Payment Status</th>
                  <th className="px-5 py-3">Order Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1ece4]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#faf8f5]/50">
                    <td className="px-5 py-4">
                      <p className="font-mono font-semibold text-[#1a1917]">
                        #{o.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-[11px] text-[#8d877c]">
                        {formatDate(o.created_at)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#1a1917]">
                        {o.shipping_address?.full_name ||
                          o.profiles?.full_name ||
                          "Customer"}
                      </p>
                      <p className="text-[11px] text-[#6e6a63]">
                        {o.shipping_address?.city}, {o.shipping_address?.pincode}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium">
                        {GATEWAY_META[o.payment_gateway]?.label ||
                          o.payment_gateway}
                      </p>
                      {o.payment_reference && (
                        <p className="font-mono text-[10px] text-[#6e6a63]">
                          UTR: {o.payment_reference}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 font-bold">
                      {formatINR(Number(o.total_amount))}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={o.payment_status}
                        onChange={(e) =>
                          updateOrder(o.id, {
                            payment_status: e.target.value as PaymentStatus,
                          })
                        }
                        className="rounded-lg border border-[#dfd8cc] bg-white px-2.5 py-1.5 text-xs font-medium capitalize"
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>
                            {ps.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={o.order_status}
                        onChange={(e) =>
                          updateOrder(o.id, {
                            order_status: e.target.value as OrderStatus,
                          })
                        }
                        className="rounded-lg border border-[#dfd8cc] bg-white px-2.5 py-1.5 text-xs font-medium capitalize"
                      >
                        {ORDER_STATUSES.map((os) => (
                          <option key={os} value={os}>
                            {os}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
