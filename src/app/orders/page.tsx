"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareWarning,
  Package,
  Wrench,
  X,
} from "lucide-react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { useAuth } from "@/components/providers/AuthProvider";
import type { Complaint, Order } from "@/types/database";
import { cn, formatDate, formatINR, GATEWAY_META, optimizeMediaUrl } from "@/lib/utils";

const STATUS_STEPS = ["pending", "working", "resolved"] as const;

export default function OrdersPage() {
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Complaint modal state
  const [complaintOrder, setComplaintOrder] = useState<Order | null>(null);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [ordersRes, complaintsRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/complaints", { cache: "no-store" }),
      ]);
      const ordersJson = await ordersRes.json();
      const complaintsJson = await complaintsRes.json();
      if (!ordersRes.ok) throw new Error(ordersJson.error || "Failed loading orders.");
      setOrders(ordersJson.orders ?? []);
      setComplaints(complaintsJson.complaints ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) loadData();
  }, [authLoading, loadData]);

  const handleRaiseComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintOrder) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: complaintOrder.id,
          subject: subject.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit complaint.");

      setComplaints((prev) => [data.complaint as Complaint, ...prev]);
      setComplaintOrder(null);
      setSubject("");
      setDescription("");
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Complaint submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
            Account &amp; Support
          </p>
          <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
            My Orders &amp; Complaints
          </h1>
        </div>

        {!authLoading && !user ? (
          <div className="rounded-3xl border border-[#e6e0d6] bg-white p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-[#9f5236]" />
            <p className="font-display mt-3 text-3xl font-semibold">
              Sign in to view your orders
            </p>
            <button
              type="button"
              onClick={() => openAuthModal("/orders")}
              className="mt-5 rounded-full bg-[#1a1917] px-7 py-3 text-sm font-semibold text-white hover:bg-[#9f5236]"
            >
              Sign In
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#6e6a63]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading your orders...
          </div>
        ) : (
          <div className="space-y-12">
            {error && (
              <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            )}

            {/* Orders List */}
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
                Order History ({orders.length})
              </h2>

              {orders.length === 0 ? (
                <div className="rounded-3xl border border-[#e6e0d6] bg-white p-10 text-center">
                  <p className="text-sm text-[#6e6a63]">
                    You haven&apos;t placed any orders yet.
                  </p>
                  <Link
                    href="/"
                    className="mt-4 inline-block rounded-full bg-[#1a1917] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#9f5236]"
                  >
                    Explore Products
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <article
                      key={order.id}
                      className="overflow-hidden rounded-3xl border border-[#e6e0d6] bg-white"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1ece4] bg-[#faf8f5] px-5 py-3.5 text-xs">
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="font-mono font-semibold text-[#1a1917]">
                            #{order.id.slice(0, 8).toUpperCase()}
                          </span>
                          <span className="text-[#6e6a63]">
                            {formatDate(order.created_at)}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-[#6e6a63] border border-[#e6e0d6]">
                            {GATEWAY_META[order.payment_gateway]?.label ||
                              order.payment_gateway}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold capitalize text-[#1e6b52]">
                            {order.order_status}
                          </span>
                          <span className="rounded-full bg-[#efeae1] px-2.5 py-0.5 font-semibold capitalize text-[#4f4b45]">
                            {order.payment_status.replace("_", " ")}
                          </span>
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="space-y-3">
                          {(order.items ?? []).map((item, idx) => (
                            <div
                              key={`${item.product_id}-${idx}`}
                              className="flex items-center gap-3.5"
                            >
                              {item.image_url ? (
                                <img
                                  src={optimizeMediaUrl(item.image_url, {
                                    width: 140,
                                  })}
                                  alt={item.title}
                                  className="h-14 w-12 rounded-lg bg-[#f1ece4] object-cover"
                                />
                              ) : (
                                <div className="h-14 w-12 rounded-lg bg-[#f1ece4]" />
                              )}
                              <div className="flex-1 min-w-0">
                                <Link
                                  href={`/product/${item.slug}`}
                                  className="truncate text-sm font-semibold text-[#1a1917] hover:text-[#9f5236]"
                                >
                                  {item.title}
                                </Link>
                                <p className="text-xs text-[#6e6a63]">
                                  Qty {item.quantity} × {formatINR(item.price)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#f1ece4] pt-4">
                          <p className="text-sm font-bold text-[#1a1917]">
                            Total: {formatINR(Number(order.total_amount))}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setComplaintOrder(order);
                              setModalError(null);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8cc] bg-white px-4 py-2 text-xs font-semibold text-[#1a1917] transition hover:border-[#9f5236] hover:text-[#9f5236]"
                          >
                            <MessageSquareWarning className="h-3.5 w-3.5" />
                            Raise a Complaint
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Live Complaint Tracking */}
            <section className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#1a1917]">
                Complaint Tracker ({complaints.length})
              </h2>

              {complaints.length === 0 ? (
                <div className="rounded-3xl border border-[#e6e0d6] bg-white px-6 py-8 text-center text-sm text-[#6e6a63]">
                  No complaints raised. Need help with an order? Click
                  &ldquo;Raise a Complaint&rdquo; above.
                </div>
              ) : (
                <div className="space-y-4">
                  {complaints.map((c) => {
                    const stepIdx = STATUS_STEPS.indexOf(c.status);
                    return (
                      <article
                        key={c.id}
                        className="rounded-3xl border border-[#e6e0d6] bg-white p-6 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold text-[#1a1917]">
                              {c.subject}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#6e6a63]">
                              Order #{c.order_id.slice(0, 8).toUpperCase()} •
                              Updated {formatDate(c.updated_at)}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide",
                              c.status === "resolved"
                                ? "bg-emerald-50 text-[#1e6b52]"
                                : c.status === "working"
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-amber-50 text-amber-800"
                            )}
                          >
                            {c.status}
                          </span>
                        </div>

                        <p className="text-sm text-[#4f4b45]">
                          {c.description}
                        </p>

                        {/* Progress Stepper */}
                        <div className="grid grid-cols-3 gap-2 pt-2">
                          {STATUS_STEPS.map((st, idx) => {
                            const reached = idx <= stepIdx;
                            const Icon =
                              st === "resolved"
                                ? CheckCircle2
                                : st === "working"
                                  ? Wrench
                                  : Clock;
                            return (
                              <div
                                key={st}
                                className={cn(
                                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold capitalize",
                                  reached
                                    ? st === "resolved"
                                      ? "border-emerald-200 bg-emerald-50 text-[#1e6b52]"
                                      : "border-[#1a1917] bg-[#1a1917] text-white"
                                    : "border-[#ece6dc] bg-[#faf8f5] text-[#9c9589]"
                                )}
                              >
                                <Icon className="h-3.5 w-3.5 shrink-0" />
                                {st}
                              </div>
                            );
                          })}
                        </div>

                        {c.admin_notes && (
                          <div className="rounded-2xl border border-[#e6e0d6] bg-[#faf8f5] p-4">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9f5236]">
                              Support Team Reply
                            </p>
                            <p className="mt-1 text-sm text-[#1a1917]">
                              {c.admin_notes}
                            </p>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Raise Complaint Modal */}
      {complaintOrder && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setComplaintOrder(null)}
        >
          <form
            onSubmit={handleRaiseComplaint}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-3xl border border-[#e6e0d6] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9f5236]">
                  Order #{complaintOrder.id.slice(0, 8).toUpperCase()}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#1a1917]">
                  Raise a Complaint
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setComplaintOrder(null)}
                className="rounded-full p-1.5 text-[#6e6a63] hover:bg-[#f1ece4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {modalError}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold">Subject</label>
              <input
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Size exchange requested / Damaged item"
                className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Description
              </label>
              <textarea
                required
                rows={4}
                minLength={10}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue clearly so our team can resolve it fast..."
                className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2.5 text-sm focus:border-[#9f5236] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComplaintOrder(null)}
                className="rounded-full px-5 py-2.5 text-xs font-semibold text-[#6e6a63] hover:bg-[#f1ece4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#1a1917] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#9f5236] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Ticket
              </button>
            </div>
          </form>
        </div>
      )}

      <Footer />
    </div>
  );
}
