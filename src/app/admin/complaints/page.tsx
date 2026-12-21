"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import type { Complaint, ComplaintStatus, Profile } from "@/types/database";
import { useAuth } from "@/components/providers/AuthProvider";
import { AccessDenied } from "@/components/admin/AccessDenied";
import { cn, formatDate, hasPermission } from "@/lib/utils";

type StaffMember = Pick<Profile, "id" | "full_name" | "email" | "role">;

interface DraftState {
  status: ComplaintStatus;
  assigned_staff_id: string;
  admin_notes: string;
}

export default function AdminComplaintsPage() {
  const { profile } = useAuth();
  const allowed = hasPermission(profile, "can_manage_complaints");

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | ComplaintStatus>("all");
  const [drafts, setDrafts] = useState<Record<string, DraftState>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/complaints", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed loading complaints.");
      const list = (data.complaints ?? []) as Complaint[];
      setComplaints(list);
      setStaff((data.staff ?? []) as StaffMember[]);

      const nextDrafts: Record<string, DraftState> = {};
      for (const c of list) {
        nextDrafts[c.id] = {
          status: c.status,
          assigned_staff_id: c.assigned_staff_id || "",
          admin_notes: c.admin_notes || "",
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load complaints.");
    } finally {
      setLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    return {
      all: complaints.length,
      pending: complaints.filter((c) => c.status === "pending").length,
      working: complaints.filter((c) => c.status === "working").length,
      resolved: complaints.filter((c) => c.status === "resolved").length,
    };
  }, [complaints]);

  const filtered = useMemo(() => {
    if (activeTab === "all") return complaints;
    return complaints.filter((c) => c.status === activeTab);
  }, [complaints, activeTab]);

  if (profile && !allowed) {
    return (
      <AccessDenied
        title="Complaint Desk Restricted"
        message="You need the 'Manage Complaints' permission to view or update support tickets."
      />
    );
  }

  const updateDraft = (id: string, patch: Partial<DraftState>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? {
          status: "pending",
          assigned_staff_id: "",
          admin_notes: "",
        }),
        ...patch,
      },
    }));
  };

  const handleSave = async (id: string) => {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/complaints/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: draft.status,
          assigned_staff_id: draft.assigned_staff_id || null,
          admin_notes: draft.admin_notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update complaint.");

      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? (data.complaint as Complaint) : c))
      );
      setNotice("Complaint updated — customer sees the new status immediately.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9f5236]">
          Customer Resolution
        </p>
        <h1 className="font-display mt-1 text-4xl font-semibold text-[#1a1917]">
          Complaint Desk
        </h1>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["all", "pending", "working", "resolved"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold capitalize transition",
              activeTab === tab
                ? "bg-[#1a1917] text-white"
                : "border border-[#e0d9cd] bg-white text-[#6e6a63] hover:text-[#1a1917]"
            )}
          >
            {tab}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px]",
                activeTab === tab
                  ? "bg-white/20 text-white"
                  : "bg-[#f1ece4] text-[#6e6a63]"
              )}
            >
              {counts[tab]}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#6e6a63]">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading tickets...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#e6e0d6] bg-white px-6 py-14 text-center text-sm text-[#6e6a63]">
          No complaints in the &ldquo;{activeTab}&rdquo; queue.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => {
            const draft = drafts[c.id] ?? {
              status: c.status,
              assigned_staff_id: c.assigned_staff_id || "",
              admin_notes: c.admin_notes || "",
            };
            return (
              <article
                key={c.id}
                className="rounded-3xl border border-[#e6e0d6] bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-[#1a1917]">
                        {c.subject}
                      </h3>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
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
                    <p className="mt-1 text-xs text-[#6e6a63]">
                      Order #{c.order_id.slice(0, 8).toUpperCase()} • Raised by{" "}
                      <strong>{c.customer?.full_name || "Customer"}</strong> (
                      {c.customer?.email || c.customer?.phone || "No contact"})
                      • {formatDate(c.created_at)}
                    </p>
                  </div>
                </div>

                <p className="rounded-2xl bg-[#faf8f5] p-4 text-sm text-[#36332e]">
                  {c.description}
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        updateDraft(c.id, {
                          status: e.target.value as ComplaintStatus,
                        })
                      }
                      className="w-full rounded-xl border border-[#dfd8cc] bg-white px-3.5 py-2 text-sm focus:border-[#9f5236] focus:outline-none"
                    >
                      <option value="pending">Pending</option>
                      <option value="working">Working</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Assign to Staff
                    </label>
                    <select
                      value={draft.assigned_staff_id}
                      onChange={(e) =>
                        updateDraft(c.id, { assigned_staff_id: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#dfd8cc] bg-white px-3.5 py-2 text-sm focus:border-[#9f5236] focus:outline-none"
                    >
                      <option value="">Unassigned</option>
                      {staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.full_name || s.email} ({s.role.replace("_", " ")})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Resolution Reply / Notes (visible to customer)
                  </label>
                  <textarea
                    rows={2}
                    value={draft.admin_notes}
                    onChange={(e) =>
                      updateDraft(c.id, { admin_notes: e.target.value })
                    }
                    placeholder="Share replacement tracking ID or resolution update..."
                    className="w-full rounded-xl border border-[#dfd8cc] px-4 py-2 text-sm focus:border-[#9f5236] focus:outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingId === c.id}
                    onClick={() => handleSave(c.id)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1a1917] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#9f5236] disabled:opacity-60"
                  >
                    {savingId === c.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save Update
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
